"""
Downloads a starter tile catalog using icrawler (Bing image search).
Searches for real tile product images across multiple categories and styles.
No API key needed.

Usage:
  python manage.py import_tiles
  python manage.py import_tiles --per_query 15
"""

import os, io, shutil, random
from django.core.management.base import BaseCommand
from django.conf import settings
from services.models import TileProduct
from PIL import Image as PILImage
from icrawler.builtin import BingImageCrawler

TILE_QUERIES = [
    # (display_name, category, color, bing_query)
    # ── Marble ────────────────────────────────────────────────────────────────
    ('White Marble Floor Tile',        'Marble',    'White',  'white marble floor tile product photo'),
    ('Beige Marble Wall Tile',         'Marble',    'Beige',  'beige marble wall tile clean background'),
    ('Black Marble Tile',              'Marble',    'Black',  'black marble tile polished product shot'),
    ('Grey Marble Tile',               'Marble',    'Grey',   'grey marble floor tile polished product'),
    ('Gold Marble Tile',               'Marble',    'Gold',   'gold veined marble tile luxury product'),
    ('Green Marble Tile',              'Marble',    'Green',  'green marble wall tile product photo'),
    ('Brown Marble Tile',              'Marble',    'Brown',  'brown marble floor tile polished'),
    # ── Ceramic ───────────────────────────────────────────────────────────────
    ('Terracotta Floor Tile',          'Ceramic',   'Brown',  'terracotta ceramic floor tile product photo'),
    ('White Subway Ceramic Tile',      'Ceramic',   'White',  'white subway ceramic wall tile product'),
    ('Blue Moroccan Tile',             'Ceramic',   'Blue',   'blue moroccan ceramic decorative tile'),
    ('Green Zellige Tile',             'Ceramic',   'Green',  'green zellige handmade ceramic tile'),
    ('Glossy White Kitchen Tile',      'Ceramic',   'White',  'glossy white ceramic kitchen backsplash tile'),
    ('Rustic Brown Floor Tile',        'Ceramic',   'Brown',  'rustic brown ceramic floor tile matte'),
    ('Navy Blue Ceramic Wall Tile',    'Ceramic',   'Blue',   'navy blue ceramic wall tile glossy product'),
    ('Sage Green Ceramic Tile',        'Ceramic',   'Green',  'sage green ceramic wall tile matte product'),
    ('Cream Ceramic Floor Tile',       'Ceramic',   'Beige',  'cream off-white ceramic floor tile product'),
    ('Red Brick Ceramic Tile',         'Ceramic',   'Red',    'red brick look ceramic wall tile product'),
    ('Black Ceramic Floor Tile',       'Ceramic',   'Black',  'black matte ceramic floor tile product'),
    # ── Porcelain ─────────────────────────────────────────────────────────────
    ('Wood-Look Porcelain Tile',       'Porcelain', 'Brown',  'wood effect porcelain floor tile product'),
    ('White Porcelain Floor Tile',     'Porcelain', 'White',  'white polished porcelain floor tile'),
    ('Grey Porcelain Wall Tile',       'Porcelain', 'Grey',   'grey matte porcelain wall tile product'),
    ('Large Format Grey Tile',         'Porcelain', 'Grey',   'large format grey porcelain floor tile 60x60'),
    ('Concrete Look Porcelain Tile',   'Porcelain', 'Grey',   'concrete look porcelain tile industrial product'),
    ('Black Porcelain Floor Tile',     'Porcelain', 'Black',  'black polished porcelain floor tile product'),
    ('Beige Porcelain Wall Tile',      'Porcelain', 'Beige',  'beige porcelain wall tile product photo'),
    ('Stone Look Porcelain Tile',      'Porcelain', 'Beige',  'stone look porcelain floor tile natural'),
    ('Outdoor Porcelain Tile',         'Porcelain', 'Grey',   'outdoor anti-slip porcelain floor tile'),
    # ── Stone ─────────────────────────────────────────────────────────────────
    ('Travertine Stone Tile',          'Stone',     'Beige',  'travertine natural stone floor tile'),
    ('Slate Grey Stone Tile',          'Stone',     'Grey',   'slate grey natural stone wall tile'),
    ('Beige Travertine Tile',          'Stone',     'Beige',  'beige travertine polished tile product'),
    ('Black Slate Tile',               'Stone',     'Black',  'black slate natural stone tile'),
    ('Sandstone Floor Tile',           'Stone',     'Beige',  'sandstone natural floor tile product photo'),
    ('Limestone Wall Tile',            'Stone',     'White',  'limestone natural stone wall tile product'),
    ('Quartzite Floor Tile',           'Stone',     'White',  'quartzite natural stone floor tile'),
    ('Basalt Stone Tile',              'Stone',     'Black',  'basalt black natural stone floor tile'),
    # ── Cement ────────────────────────────────────────────────────────────────
    ('Grey Cement Tile',               'Cement',    'Grey',   'grey cement concrete floor tile product'),
    ('Patterned Encaustic Tile',       'Cement',    'Multi',  'encaustic patterned cement tile decorative'),
    ('White Cement Wall Tile',         'Cement',    'White',  'white cement wall tile minimalist product'),
    ('Charcoal Cement Floor Tile',     'Cement',    'Black',  'charcoal dark cement floor tile product'),
    ('Geometric Cement Tile',          'Cement',    'Multi',  'geometric pattern cement floor tile colorful'),
    # ── Mosaic ────────────────────────────────────────────────────────────────
    ('Hexagon Mosaic Tile',            'Mosaic',    'White',  'white hexagon mosaic bathroom tile'),
    ('Glass Mosaic Tile',              'Mosaic',    'Blue',   'glass mosaic tile blue bathroom product'),
    ('Penny Round Mosaic Tile',        'Mosaic',    'White',  'penny round white mosaic tile product'),
    ('Black Hexagon Mosaic Tile',      'Mosaic',    'Black',  'black hexagon mosaic floor tile product'),
    ('Gold Metal Mosaic Tile',         'Mosaic',    'Gold',   'gold metallic mosaic wall tile product'),
    ('Marble Mosaic Tile',             'Mosaic',    'White',  'white marble mosaic bathroom floor tile'),
]

IMAGES_PER_QUERY = 15
TEMP_DIR = os.path.join(settings.BASE_DIR, 'tile_temp')

PRICE_RANGES = {
    'Marble':    (80, 350),
    'Porcelain': (40, 180),
    'Ceramic':   (25, 120),
    'Stone':     (60, 280),
    'Cement':    (45, 200),
    'Mosaic':    (55, 220),
}


class Command(BaseCommand):
    help = 'Downloads tile product images via Bing and imports them into TileProduct catalog.'

    def add_arguments(self, parser):
        parser.add_argument('--per_query', type=int, default=IMAGES_PER_QUERY)
        parser.add_argument('--clear', action='store_true',
                            help='Delete all existing TileProduct records first')

    def handle(self, *args, **kwargs):
        if kwargs['clear']:
            n = TileProduct.objects.count()
            TileProduct.objects.all().delete()
            self.stdout.write(self.style.WARNING(f'Cleared {n} existing tiles.'))

        per_query = kwargs['per_query']
        media_dir = os.path.join(settings.MEDIA_ROOT, 'tiles')
        os.makedirs(media_dir, exist_ok=True)
        os.makedirs(TEMP_DIR, exist_ok=True)

        total   = 0
        errors  = 0

        self.stdout.write(f'Running {len(TILE_QUERIES)} queries ({per_query} images each)...\n')

        for display_name, category, color, query in TILE_QUERIES:
            query_dir = os.path.join(TEMP_DIR, display_name.replace(' ', '_'))
            os.makedirs(query_dir, exist_ok=True)

            self.stdout.write(f'[{category}] {display_name}')

            try:
                crawler = BingImageCrawler(
                    storage={'root_dir': query_dir},
                    feeder_threads=1,
                    parser_threads=1,
                    downloader_threads=3,
                )
                crawler.crawl(keyword=query, max_num=per_query, min_size=(200, 200))
            except Exception as e:
                self.stdout.write(self.style.ERROR(f'  Bing error: {e}'))
                errors += 1
                continue

            downloaded = [
                f for f in os.listdir(query_dir)
                if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))
            ]

            imported_this = 0
            for fname in downloaded:
                fpath = os.path.join(query_dir, fname)
                try:
                    with open(fpath, 'rb') as f:
                        img_bytes = f.read()

                    if len(img_bytes) < 5000:
                        continue

                    # Convert to JPEG
                    pil_img = PILImage.open(io.BytesIO(img_bytes)).convert('RGB')
                    w, h = pil_img.size
                    if w < 150 or h < 150:
                        continue
                    buf = io.BytesIO()
                    pil_img.save(buf, 'JPEG', quality=88)

                    file_name = f'{category}_{total:04d}.jpg'
                    save_path = os.path.join(media_dir, file_name)
                    with open(save_path, 'wb') as out:
                        out.write(buf.getvalue())

                    price_min, price_max = PRICE_RANGES.get(category, (30, 150))
                    price = round(random.uniform(price_min, price_max) / 5) * 5

                    TileProduct.objects.create(
                        name=display_name,
                        category=category,
                        color=color,
                        price=price,
                        image=f'tiles/{file_name}',
                        supplier='Sample Supplier',
                    )

                    total += 1
                    imported_this += 1

                except Exception as e:
                    errors += 1

            self.stdout.write(f'  -> {imported_this} imported')
            shutil.rmtree(query_dir, ignore_errors=True)

        shutil.rmtree(TEMP_DIR, ignore_errors=True)

        self.stdout.write('\n' + '=' * 50)
        self.stdout.write(f'  Total imported : {total}')
        self.stdout.write(f'  Errors         : {errors}')
        self.stdout.write(f'  Total in DB    : {TileProduct.objects.count()}')
        self.stdout.write('=' * 50)
        self.stdout.write('\nNext step: python manage.py build_tile_index')
