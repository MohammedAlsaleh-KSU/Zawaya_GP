"""
Imports the processed ABO furniture catalog into the Django DB.

Run AFTER process_abo.py has been executed in the amzone folder.

Usage:
  python manage.py import_abo --catalog "C:/Users/mlook/Downloads/scrape images/amzone/catalog.json"

Options:
  --catalog   Path to catalog.json produced by process_abo.py
  --clear     Delete all existing FurnitureItem records first
"""

import os, json, shutil, random
from django.core.management.base import BaseCommand
from django.conf import settings
from services.models import FurnitureItem, Theme, RoomType

PRICE_RANGES = {
    'Sofas & armchairs':    (1500, 5500),
    'Chairs':               (250,  1200),
    'Tables & desks':       (300,  1800),
    'Bookshelves':          (400,  1800),
    'Cabinets & cupboards': (600,  2500),
}

# Friendly display names per (theme, category)
DISPLAY_NAMES = {
    ('Sofas & armchairs', 'Modern'):      'Modern Sofa',
    ('Sofas & armchairs', 'Classic'):     'Classic Sofa',
    ('Sofas & armchairs', 'Neo Classic'): 'Luxury Velvet Sofa',
    ('Chairs',            'Modern'):      'Modern Accent Chair',
    ('Chairs',            'Classic'):     'Classic Armchair',
    ('Chairs',            'Neo Classic'): 'Luxury Velvet Armchair',
    ('Tables & desks',    'Modern'):      'Modern Coffee Table',
    ('Tables & desks',    'Classic'):     'Classic Wooden Table',
    ('Tables & desks',    'Neo Classic'): 'Luxury Marble Table',
    ('Bookshelves',       'Modern'):      'Modern Bookshelf',
    ('Bookshelves',       'Classic'):     'Classic Bookcase',
    ('Bookshelves',       'Neo Classic'): 'Neo Classic Bookcase',
    ('Cabinets & cupboards', 'Modern'):   'Modern Sideboard',
    ('Cabinets & cupboards', 'Classic'):  'Classic Display Cabinet',
    ('Cabinets & cupboards', 'Neo Classic'): 'Luxury Display Cabinet',
}


class Command(BaseCommand):
    help = 'Imports ABO furniture catalog into the DB.'

    def add_arguments(self, parser):
        parser.add_argument('--catalog', required=True, help='Path to catalog.json')
        parser.add_argument('--clear', action='store_true',
                            help='Delete all FurnitureItem records before importing')

    def handle(self, *args, **kwargs):
        catalog_path = kwargs['catalog']
        if not os.path.exists(catalog_path):
            self.stdout.write(self.style.ERROR(f'catalog.json not found: {catalog_path}'))
            return

        if kwargs['clear']:
            n = FurnitureItem.objects.count()
            FurnitureItem.objects.all().delete()
            self.stdout.write(self.style.WARNING(f'Cleared {n} existing records.'))

        # Setup themes + room type
        modern,      _ = Theme.objects.get_or_create(name='Modern')
        classic,     _ = Theme.objects.get_or_create(name='Classic')
        neo_classic, _ = Theme.objects.get_or_create(name='Neo Classic')
        theme_obj = {'Modern': modern, 'Classic': classic, 'Neo Classic': neo_classic}
        living_room, _ = RoomType.objects.get_or_create(name='Living Room')

        media_dest = os.path.join(settings.MEDIA_ROOT, 'furniture')
        os.makedirs(media_dest, exist_ok=True)

        with open(catalog_path, encoding='utf-8') as f:
            catalog = json.load(f)

        self.stdout.write(f'Importing {len(catalog)} items from catalog...')

        total = 0
        skipped = 0
        theme_counts = {'Modern': 0, 'Classic': 0, 'Neo Classic': 0}

        for entry in catalog:
            src = entry.get('local_path', '')
            if not os.path.exists(src):
                self.stdout.write(self.style.WARNING(f'  Missing image: {src}'))
                skipped += 1
                continue

            theme_label = entry['theme']
            category    = entry['category']

            dest_name = f'{theme_label.replace(" ", "_")}_{category.split()[0]}_{total:04d}.jpg'
            dest_path = os.path.join(media_dest, dest_name)

            try:
                shutil.copy2(src, dest_path)
            except Exception as e:
                self.stdout.write(self.style.ERROR(f'  Copy error: {e}'))
                skipped += 1
                continue

            price_min, price_max = PRICE_RANGES.get(category, (500, 2000))
            price = round(random.uniform(price_min, price_max) / 50) * 50

            # Use the actual product name from ABO, fall back to display name
            name = entry.get('name', '') or DISPLAY_NAMES.get((category, theme_label), display_name)
            # Trim to something reasonable
            name = name[:120]

            item = FurnitureItem.objects.create(
                name=name,
                category=category,
                price=price,
                image=f'furniture/{dest_name}',
            )
            item.themes.add(theme_obj[theme_label])
            item.room_types.add(living_room)

            total += 1
            theme_counts[theme_label] += 1
            self.stdout.write(f'  [{theme_label}] {name[:60]}  SAR {price}')

        self.stdout.write('\n' + '=' * 60)
        self.stdout.write('IMPORT COMPLETE')
        self.stdout.write('=' * 60)
        self.stdout.write(f'  Imported  : {total}')
        self.stdout.write(f'  Skipped   : {skipped}')
        for t, n in theme_counts.items():
            self.stdout.write(f'  {t:<12}: {n}')
        self.stdout.write(f'  Total DB  : {FurnitureItem.objects.count()}')

        from django.db.models import Count
        self.stdout.write('\n  Category breakdown:')
        for cat in FurnitureItem.objects.values('category').annotate(n=Count('id')).order_by('-n'):
            self.stdout.write(f'    {cat["category"]}: {cat["n"]}')
        self.stdout.write('=' * 60)
