"""
Downloads furniture product images (Bing via icrawler) and validates with Gemini Vision.

HOW IT WORKS:
1. icrawler scrapes Bing Images for each (theme x category) query — no API key
2. Each image is sent to Gemini Vision:
   - Is this a clear product/catalog shot of the right furniture type?
   - Does it match the style (Modern / Classic / Neo Classic)?
3. Confirmed images are saved to media/furniture/ and inserted into the DB
4. SAR prices are assigned per category

WHY THIS APPROACH:
- Bing returns product-catalog style images when queries include "product photo" / "white background"
- Gemini rejects lifestyle/room shots, wrong styles, and off-category images
- Result: a clean, typed, priced furniture catalog ready for AI room staging
"""

import os, io, random, shutil, time
from django.core.management.base import BaseCommand
from django.conf import settings
from services.models import FurnitureItem, Theme, RoomType
from google import genai
from google.genai import types
from PIL import Image as PILImage
from icrawler.builtin import BingImageCrawler

PRICE_RANGES = {
    'Sofas & armchairs':    (1500, 5500),
    'Chairs':               (250,  1200),
    'Tables & desks':       (300,  1800),
    'TV & media furniture': (800,  3000),
    'Cabinets & cupboards': (600,  2500),
    'Bookshelves':          (400,  1800),
}

# ── Search targets ─────────────────────────────────────────────────────────────
# Format: (theme, category, display_name, bing_query)
# Queries are written to get PRODUCT / CATALOG photos, not room lifestyle shots.
# "white background" / "product photo" / "isolated" push Bing toward catalog images.
SEARCH_TARGETS = [

    # ── MODERN ────────────────────────────────────────────────────────────────
    ('Modern', 'Sofas & armchairs', 'Modern Sofa',
     'modern sectional sofa minimalist white background product photo'),
    ('Modern', 'Sofas & armchairs', 'Modern Fabric Sofa',
     'contemporary 3 seater sofa grey fabric minimalist product shot'),
    ('Modern', 'Chairs', 'Modern Lounge Chair',
     'modern lounge accent chair minimalist white background product'),
    ('Modern', 'Chairs', 'Modern Dining Chair',
     'modern scandinavian dining chair wood legs white background product'),
    ('Modern', 'Tables & desks', 'Modern Coffee Table',
     'modern coffee table minimalist marble wood white background product'),
    ('Modern', 'Tables & desks', 'Modern Side Table',
     'modern round side table metal legs white background product photo'),
    ('Modern', 'TV & media furniture', 'Modern TV Stand',
     'modern floating TV console walnut wood minimalist product photo'),
    ('Modern', 'Cabinets & cupboards', 'Modern Sideboard',
     'modern sideboard cabinet minimalist white background product photo'),
    ('Modern', 'Bookshelves', 'Modern Open Bookshelf',
     'modern open bookshelf unit white oak minimalist product photo'),

    # ── CLASSIC ───────────────────────────────────────────────────────────────
    ('Classic', 'Sofas & armchairs', 'Chesterfield Sofa',
     'chesterfield sofa tufted leather traditional dark wood legs product photo'),
    ('Classic', 'Sofas & armchairs', 'Classic Roll Arm Sofa',
     'classic rolled arm sofa traditional fabric mahogany legs white background'),
    ('Classic', 'Chairs', 'Wingback Armchair',
     'wingback armchair traditional fabric classic wooden legs product photo'),
    ('Classic', 'Chairs', 'Classic Carved Chair',
     'classic carved wooden dining chair traditional antique style product photo'),
    ('Classic', 'Tables & desks', 'Classic Wooden Coffee Table',
     'traditional dark wood coffee table carved legs classic antique style product'),
    ('Classic', 'Tables & desks', 'Classic Console Table',
     'classic wooden console table carved traditional dark wood product photo'),
    ('Classic', 'TV & media furniture', 'Classic TV Cabinet',
     'classic solid wood TV cabinet traditional doors dark mahogany product photo'),
    ('Classic', 'Cabinets & cupboards', 'Classic Display Cabinet',
     'traditional wooden display cabinet glass doors dark wood classic product'),
    ('Classic', 'Bookshelves', 'Classic Solid Wood Bookcase',
     'classic solid wood bookcase traditional library dark mahogany product photo'),

    # ── NEO CLASSIC ───────────────────────────────────────────────────────────
    ('Neo Classic', 'Sofas & armchairs', 'Luxury Tufted Velvet Sofa',
     'luxury velvet tufted sofa gold legs neo classical elegant white background product'),
    ('Neo Classic', 'Sofas & armchairs', 'Neo Classic Chesterfield Sofa',
     'neo classical chesterfield velvet sofa gold trim french style product photo'),
    ('Neo Classic', 'Chairs', 'Luxury Velvet Accent Chair',
     'luxury velvet accent armchair gold legs neo classical elegant product photo'),
    ('Neo Classic', 'Chairs', 'Neo Classic Dining Chair',
     'neo classical dining chair velvet upholstery gold legs product photo'),
    ('Neo Classic', 'Tables & desks', 'Luxury Marble Coffee Table',
     'luxury marble top coffee table gold brass frame neo classical product photo'),
    ('Neo Classic', 'Tables & desks', 'Neo Classic Side Table',
     'luxury neo classical side table gold marble top elegant product photo'),
    ('Neo Classic', 'TV & media furniture', 'Neo Classic TV Console',
     'neo classical TV console white lacquer gold handles luxury product photo'),
    ('Neo Classic', 'Cabinets & cupboards', 'Luxury Display Cabinet',
     'luxury neo classical display cabinet gold white lacquer french style product'),
    ('Neo Classic', 'Bookshelves', 'Neo Classic Bookcase',
     'luxury neo classical bookcase gold white lacquer ornate product photo'),
]

IMAGES_PER_QUERY = 20
GEMINI_MODEL = 'gemini-2.5-flash'
TEMP_DIR = os.path.join(os.path.dirname(settings.BASE_DIR), 'furniture_temp')


class Command(BaseCommand):
    help = 'Downloads furniture images via Bing and imports with Gemini validation.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Delete all existing FurnitureItem records before starting',
        )

    def handle(self, *args, **kwargs):
        if kwargs['clear']:
            n = FurnitureItem.objects.count()
            FurnitureItem.objects.all().delete()
            self.stdout.write(self.style.WARNING(f'Cleared {n} existing records.'))

        self.stdout.write('Setting up Gemini client and DB...')
        client = genai.Client(api_key=settings.GEMINI_API_KEY)

        modern,      _ = Theme.objects.get_or_create(name='Modern')
        classic,     _ = Theme.objects.get_or_create(name='Classic')
        neo_classic, _ = Theme.objects.get_or_create(name='Neo Classic')
        theme_map = {'Modern': modern, 'Classic': classic, 'Neo Classic': neo_classic}
        living_room, _ = RoomType.objects.get_or_create(name='Living Room')

        media_dir = os.path.join(settings.MEDIA_ROOT, 'furniture')
        os.makedirs(media_dir, exist_ok=True)
        os.makedirs(TEMP_DIR, exist_ok=True)

        total_imported = 0
        theme_counts = {'Modern': 0, 'Classic': 0, 'Neo Classic': 0}
        rejected = 0
        errors = 0

        self.stdout.write(f'Running {len(SEARCH_TARGETS)} Bing searches ({IMAGES_PER_QUERY} images each)...')
        self.stdout.write('-' * 60)

        for theme_label, category, display_name, query in SEARCH_TARGETS:
            price_min, price_max = PRICE_RANGES[category]
            query_dir = os.path.join(TEMP_DIR, f'{theme_label}_{display_name}'.replace(' ', '_'))
            os.makedirs(query_dir, exist_ok=True)

            self.stdout.write(f'\n[{theme_label}] {display_name}')
            self.stdout.write(f'  Query: "{query}"')

            # ── Bing download ─────────────────────────────────────────────────
            try:
                crawler = BingImageCrawler(
                    storage={'root_dir': query_dir},
                    feeder_threads=1,
                    parser_threads=1,
                    downloader_threads=4,
                )
                crawler.crawl(keyword=query, max_num=IMAGES_PER_QUERY, min_size=(400, 400))
            except Exception as e:
                self.stdout.write(self.style.ERROR(f'  Bing crawl error: {e}'))
                errors += 1
                continue

            downloaded = [
                f for f in os.listdir(query_dir)
                if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))
            ]
            self.stdout.write(f'  Downloaded {len(downloaded)} raw images, validating...')

            imported_this = 0

            for fname in downloaded:
                fpath = os.path.join(query_dir, fname)
                try:
                    with open(fpath, 'rb') as f:
                        img_bytes = f.read()

                    if len(img_bytes) < 8000:
                        errors += 1
                        continue

                    # Convert to JPEG
                    pil_img = PILImage.open(io.BytesIO(img_bytes)).convert('RGB')
                    # Reject images that are too small or obviously not product shots
                    w, h = pil_img.size
                    if w < 300 or h < 300:
                        errors += 1
                        continue

                    buf = io.BytesIO()
                    pil_img.save(buf, 'JPEG', quality=85)
                    img_bytes = buf.getvalue()

                    # ── Gemini validation ──────────────────────────────────────
                    gemini_resp = client.models.generate_content(
                        model=GEMINI_MODEL,
                        contents=[
                            types.Part.from_bytes(data=img_bytes, mime_type='image/jpeg'),
                            (
                                f"Look at this image carefully. Answer YES only if ALL of these are true:\n"
                                f"1. It clearly shows a {display_name} as the MAIN subject\n"
                                f"2. It looks like a product/catalog photo (clean or simple background, "
                                f"not a cluttered room or lifestyle shot)\n"
                                f"3. The style matches '{theme_label}':\n"
                                f"   Modern = minimalist, clean lines, flat surfaces, no ornament, "
                                f"neutral colors, Scandinavian/contemporary\n"
                                f"   Classic = traditional dark wood, ornate carved details, "
                                f"tufted leather, warm tones, antique/Victorian style\n"
                                f"   Neo Classic = luxury velvet upholstery, gold/brass accents, "
                                f"tufted buttons, elegant curved lines, French/Italian luxury style\n\n"
                                f"If ANY condition fails, answer NO.\n"
                                f"Reply with ONLY: YES or NO"
                            )
                        ]
                    )

                    answer = gemini_resp.text.strip().upper()
                    if 'YES' not in answer:
                        rejected += 1
                        time.sleep(0.2)
                        continue

                    # ── Save ──────────────────────────────────────────────────
                    file_name = (
                        f'{theme_label.replace(" ", "_")}_'
                        f'{category.split()[0]}_'
                        f'{total_imported:04d}.jpg'
                    )
                    save_path = os.path.join(media_dir, file_name)
                    with open(save_path, 'wb') as out:
                        out.write(img_bytes)

                    price = round(random.uniform(price_min, price_max) / 50) * 50

                    item = FurnitureItem.objects.create(
                        name=display_name,
                        category=category,
                        price=price,
                        image=f'furniture/{file_name}',
                    )
                    item.themes.add(theme_map[theme_label])
                    item.room_types.add(living_room)

                    theme_counts[theme_label] += 1
                    total_imported += 1
                    imported_this += 1
                    self.stdout.write(f'  SAVED {file_name}  SAR {price}')
                    time.sleep(0.4)

                except Exception as e:
                    self.stdout.write(self.style.ERROR(f'  ERROR: {str(e)[:80]}'))
                    errors += 1
                    continue

            self.stdout.write(f'  --> {imported_this} confirmed from this query')
            shutil.rmtree(query_dir, ignore_errors=True)
            time.sleep(1.5)

        # ── Final report ──────────────────────────────────────────────────────
        self.stdout.write('\n' + '=' * 60)
        self.stdout.write('FINAL REPORT')
        self.stdout.write('=' * 60)
        self.stdout.write(f'  Total imported   : {total_imported}')
        self.stdout.write(f'  Rejected by AI   : {rejected}')
        self.stdout.write(f'  Errors/skipped   : {errors}')
        self.stdout.write(f'  Modern           : {theme_counts["Modern"]}')
        self.stdout.write(f'  Classic          : {theme_counts["Classic"]}')
        self.stdout.write(f'  Neo Classic      : {theme_counts["Neo Classic"]}')
        self.stdout.write(f'  Total in DB now  : {FurnitureItem.objects.count()}')
        self.stdout.write('\n  Category breakdown:')
        from django.db.models import Count
        for cat in FurnitureItem.objects.values('category').annotate(n=Count('id')).order_by('-n'):
            self.stdout.write(f'    {cat["category"]}: {cat["n"]}')
        self.stdout.write('\n  Theme breakdown:')
        for t in Theme.objects.all():
            n = FurnitureItem.objects.filter(themes=t).count()
            self.stdout.write(f'    {t.name}: {n}')
        self.stdout.write('=' * 60)

        shutil.rmtree(TEMP_DIR, ignore_errors=True)
