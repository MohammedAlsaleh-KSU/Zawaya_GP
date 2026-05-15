"""
Downloads 10 carpet images via Bing and imports them as FurnitureItem records.
Usage:
  python manage.py import_carpets
"""
import os, io, shutil, random
from django.core.management.base import BaseCommand
from django.conf import settings
from services.models import FurnitureItem, Theme, RoomType
from PIL import Image as PILImage
from icrawler.builtin import BingImageCrawler

CARPET_QUERIES = [
    ('Classic Persian Carpet',         'classic persian area rug living room product'),
    ('Neo-Classic Ornate Carpet',       'neo classic ornate carpet rug gold beige product'),
    ('Modern Geometric Carpet',         'modern geometric area rug living room product'),
    ('Soft Beige Living Room Carpet',   'beige neutral soft area rug living room'),
    ('Dark Navy Blue Carpet',           'navy blue large area rug living room product'),
    ('Ivory Wool Carpet',               'ivory cream wool area rug luxury product'),
    ('Grey Modern Area Rug',            'grey modern minimalist area rug product'),
    ('Vintage Bohemian Carpet',         'vintage bohemian colorful area rug living room'),
    ('Brown Leather Pattern Carpet',    'brown leather pattern area rug product'),
    ('Classic Red Persian Carpet',      'red traditional persian carpet rug product'),
]

PRICE_RANGE = (200, 1800)
TEMP_DIR = os.path.join(settings.BASE_DIR, 'carpet_temp')

STYLE_MAP = {
    'Classic Persian Carpet':       ['Classic'],
    'Neo-Classic Ornate Carpet':    ['Neo Classic'],
    'Modern Geometric Carpet':      ['Modern'],
    'Soft Beige Living Room Carpet':['Classic', 'Neo Classic', 'Modern'],
    'Dark Navy Blue Carpet':        ['Modern'],
    'Ivory Wool Carpet':            ['Neo Classic', 'Classic'],
    'Grey Modern Area Rug':         ['Modern'],
    'Vintage Bohemian Carpet':      ['Modern'],
    'Brown Leather Pattern Carpet': ['Classic'],
    'Classic Red Persian Carpet':   ['Classic'],
}


class Command(BaseCommand):
    help = 'Downloads 10 carpet images and adds them to FurnitureItem catalog.'

    def handle(self, *args, **kwargs):
        media_dir = os.path.join(settings.MEDIA_ROOT, 'furniture', 'carpets')
        os.makedirs(media_dir, exist_ok=True)
        os.makedirs(TEMP_DIR, exist_ok=True)

        living_room, _ = RoomType.objects.get_or_create(name='Living Room')
        total = 0

        for display_name, query in CARPET_QUERIES:
            query_dir = os.path.join(TEMP_DIR, display_name.replace(' ', '_'))
            os.makedirs(query_dir, exist_ok=True)

            self.stdout.write(f'Downloading: {display_name}')

            try:
                crawler = BingImageCrawler(
                    storage={'root_dir': query_dir},
                    feeder_threads=1, parser_threads=1, downloader_threads=2,
                )
                crawler.crawl(keyword=query, max_num=2, min_size=(300, 300))
            except Exception as e:
                self.stdout.write(self.style.ERROR(f'  Bing error: {e}'))
                continue

            downloaded = [
                f for f in os.listdir(query_dir)
                if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))
            ]

            imported = 0
            for fname in downloaded[:1]:   # 1 image per carpet type
                fpath = os.path.join(query_dir, fname)
                try:
                    with open(fpath, 'rb') as f:
                        img_bytes = f.read()
                    if len(img_bytes) < 5000:
                        continue
                    pil_img = PILImage.open(io.BytesIO(img_bytes)).convert('RGB')
                    w, h = pil_img.size
                    if w < 200 or h < 200:
                        continue
                    buf = io.BytesIO()
                    pil_img.save(buf, 'JPEG', quality=88)

                    file_name = f'Carpet_{total:04d}.jpg'
                    save_path = os.path.join(media_dir, file_name)
                    with open(save_path, 'wb') as out:
                        out.write(buf.getvalue())

                    price = round(random.uniform(*PRICE_RANGE) / 50) * 50

                    item = FurnitureItem.objects.create(
                        name=display_name,
                        category='Carpets',
                        price=price,
                        image=f'furniture/carpets/{file_name}',
                    )
                    item.room_types.add(living_room)

                    # Assign themes
                    for theme_name in STYLE_MAP.get(display_name, ['Modern']):
                        theme, _ = Theme.objects.get_or_create(name=theme_name)
                        item.themes.add(theme)

                    total += 1
                    imported += 1
                    self.stdout.write(f'  -> Imported: {display_name}')
                except Exception as e:
                    self.stdout.write(self.style.ERROR(f'  Error: {e}'))

            shutil.rmtree(query_dir, ignore_errors=True)

        shutil.rmtree(TEMP_DIR, ignore_errors=True)
        self.stdout.write(self.style.SUCCESS(f'\nDone — {total} carpets added.'))
