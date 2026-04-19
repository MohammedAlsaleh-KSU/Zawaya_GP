"""
Imports manually-sorted Open Images furniture photos into the Django DB.

Expected source structure (built by organize.py in the scrape folder):
  <SCRAPE_DIR>/database/unsorted/
    <Category>/
      Modern/     ← .jpg files
      Classic/
      Neo_Classic/

Run after you have sorted images into theme subfolders:
  python manage.py import_open_images

Optional args:
  --scrape_dir  Path to the scrape folder (default: auto-detected)
  --clear       Delete all existing FurnitureItem records first
"""

import os, shutil, random
from django.core.management.base import BaseCommand
from django.conf import settings
from services.models import FurnitureItem, Theme, RoomType

PRICE_RANGES = {
    'Sofas & armchairs':    (1500, 4500),
    'Chairs':               (250,  900),
    'Tables & desks':       (300,  1200),
    'Bookshelves':          (400,  1500),
    'Cabinets & cupboards': (600,  2000),
}

DISPLAY_NAMES = {
    ('Sofas & armchairs', 'Modern'):     'Modern Sofa',
    ('Sofas & armchairs', 'Classic'):    'Classic Sofa',
    ('Sofas & armchairs', 'Neo Classic'):'Luxury Velvet Sofa',
    ('Chairs',            'Modern'):     'Modern Chair',
    ('Chairs',            'Classic'):    'Classic Chair',
    ('Chairs',            'Neo Classic'):'Luxury Accent Chair',
    ('Tables & desks',    'Modern'):     'Modern Coffee Table',
    ('Tables & desks',    'Classic'):    'Classic Wooden Table',
    ('Tables & desks',    'Neo Classic'):'Luxury Marble Table',
    ('Bookshelves',       'Modern'):     'Modern Bookshelf',
    ('Bookshelves',       'Classic'):    'Classic Bookcase',
    ('Bookshelves',       'Neo Classic'):'Neo Classic Bookcase',
    ('Cabinets & cupboards', 'Modern'):  'Modern Sideboard',
    ('Cabinets & cupboards', 'Classic'): 'Classic Display Cabinet',
    ('Cabinets & cupboards', 'Neo Classic'): 'Luxury Display Cabinet',
}

THEME_FOLDER_MAP = {
    'Modern':      'Modern',
    'Classic':     'Classic',
    'Neo_Classic': 'Neo Classic',
}


class Command(BaseCommand):
    help = 'Imports manually-sorted Open Images furniture photos into the DB.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--scrape_dir',
            default=None,
            help='Path to the scrape images folder (auto-detected if omitted)',
        )
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Delete all existing FurnitureItem records before importing',
        )

    def handle(self, *args, **kwargs):
        # ── Locate scrape dir ─────────────────────────────────────────────────
        scrape_dir = kwargs['scrape_dir']
        if not scrape_dir:
            # Two levels up from ZAWAYA (parent of Downloads/ZAWAYA)
            zawaya_dir = settings.BASE_DIR
            candidate = os.path.join(os.path.dirname(zawaya_dir), 'scrape images', 'database', 'unsorted')
            if os.path.isdir(candidate):
                scrape_dir = candidate
            else:
                self.stdout.write(self.style.ERROR(
                    f'Could not auto-detect scrape folder. Pass --scrape_dir explicitly.\n'
                    f'Tried: {candidate}'
                ))
                return

        self.stdout.write(f'Source folder: {scrape_dir}')

        if not os.path.isdir(scrape_dir):
            self.stdout.write(self.style.ERROR(f'Folder not found: {scrape_dir}'))
            return

        # ── Optionally clear existing records ─────────────────────────────────
        if kwargs['clear']:
            count = FurnitureItem.objects.count()
            FurnitureItem.objects.all().delete()
            self.stdout.write(self.style.WARNING(f'Deleted {count} existing FurnitureItem records.'))

        # ── Ensure DB has Themes and RoomType ─────────────────────────────────
        modern,      _ = Theme.objects.get_or_create(name='Modern')
        classic,     _ = Theme.objects.get_or_create(name='Classic')
        neo_classic, _ = Theme.objects.get_or_create(name='Neo Classic')
        theme_obj = {'Modern': modern, 'Classic': classic, 'Neo Classic': neo_classic}

        living_room, _ = RoomType.objects.get_or_create(name='Living Room')

        media_dest = os.path.join(settings.MEDIA_ROOT, 'furniture')
        os.makedirs(media_dest, exist_ok=True)

        total = 0
        skipped = 0
        counts = {t: 0 for t in THEME_FOLDER_MAP.values()}

        # ── Walk category / theme subfolders ──────────────────────────────────
        for category in PRICE_RANGES:
            cat_path = os.path.join(scrape_dir, category)
            if not os.path.isdir(cat_path):
                self.stdout.write(self.style.WARNING(f'  Missing category folder: {cat_path}'))
                continue

            price_min, price_max = PRICE_RANGES[category]

            for folder_name, theme_label in THEME_FOLDER_MAP.items():
                theme_path = os.path.join(cat_path, folder_name)
                if not os.path.isdir(theme_path):
                    continue

                images = [f for f in os.listdir(theme_path) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
                if not images:
                    continue

                self.stdout.write(f'\n[{theme_label}] {category} — {len(images)} images')
                display_name = DISPLAY_NAMES.get((category, theme_label), f'{theme_label} {category}')

                for fname in images:
                    src = os.path.join(theme_path, fname)

                    if os.path.getsize(src) < 5000:
                        skipped += 1
                        continue

                    # Save to media/furniture/
                    dest_name = f'{theme_label.replace(" ", "_")}_{category.split()[0]}_{total:04d}.jpg'
                    dest_path = os.path.join(media_dest, dest_name)

                    try:
                        shutil.copy2(src, dest_path)
                    except Exception as e:
                        self.stdout.write(self.style.ERROR(f'  Copy error: {e}'))
                        skipped += 1
                        continue

                    price = round(random.uniform(price_min, price_max) / 50) * 50

                    item = FurnitureItem.objects.create(
                        name=display_name,
                        category=category,
                        price=price,
                        image=f'furniture/{dest_name}',
                    )
                    item.themes.add(theme_obj[theme_label])
                    item.room_types.add(living_room)

                    total += 1
                    counts[theme_label] += 1
                    self.stdout.write(f'  SAVED {dest_name}  SAR {price}')

        # ── Report ────────────────────────────────────────────────────────────
        self.stdout.write('\n' + '=' * 60)
        self.stdout.write('IMPORT COMPLETE')
        self.stdout.write('=' * 60)
        self.stdout.write(f'  Total imported  : {total}')
        self.stdout.write(f'  Skipped/errors  : {skipped}')
        for t, n in counts.items():
            self.stdout.write(f'  {t:<12}: {n}')
        self.stdout.write(f'  Total in DB now : {FurnitureItem.objects.count()}')
        self.stdout.write('=' * 60)
