"""
Imports carpet images from direct reliable URLs.
Usage:
  python manage.py import_carpets
"""
import os, io, random, requests
from django.core.management.base import BaseCommand
from django.conf import settings
from services.models import FurnitureItem, Theme, RoomType
from PIL import Image as PILImage

# Direct URLs to real carpet/rug product images
CARPETS = [
    {
        'name': 'Classic Persian Carpet',
        'url':  'https://images.unsplash.com/photo-1600166898405-da9535204843?w=800',
        'themes': ['Classic'],
        'price_range': (800, 1800),
    },
    {
        'name': 'Modern Geometric Area Rug',
        'url':  'https://images.unsplash.com/photo-1584069850049-b4f2f8e2c9e2?w=800',
        'themes': ['Modern'],
        'price_range': (400, 900),
    },
    {
        'name': 'Soft Neutral Beige Carpet',
        'url':  'https://images.unsplash.com/photo-1575414003080-5f3d5c12b9b3?w=800',
        'themes': ['Classic', 'Neo Classic', 'Modern'],
        'price_range': (300, 700),
    },
    {
        'name': 'Neo-Classic Ornate Carpet',
        'url':  'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800',
        'themes': ['Neo Classic'],
        'price_range': (1000, 2200),
    },
    {
        'name': 'Grey Minimalist Area Rug',
        'url':  'https://images.unsplash.com/photo-1567016526105-22da7c13161a?w=800',
        'themes': ['Modern'],
        'price_range': (350, 750),
    },
    {
        'name': 'Ivory Wool Living Room Carpet',
        'url':  'https://images.unsplash.com/photo-1586105449897-20b5efeb3233?w=800',
        'themes': ['Classic', 'Neo Classic'],
        'price_range': (600, 1400),
    },
    {
        'name': 'Dark Navy Blue Rug',
        'url':  'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800',
        'themes': ['Modern'],
        'price_range': (450, 950),
    },
    {
        'name': 'Vintage Bohemian Carpet',
        'url':  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800',
        'themes': ['Modern'],
        'price_range': (500, 1100),
    },
    {
        'name': 'Classic Red Patterned Carpet',
        'url':  'https://images.unsplash.com/photo-1600566752355-35792bedcfea?w=800',
        'themes': ['Classic'],
        'price_range': (700, 1600),
    },
    {
        'name': 'Brown Earthy Tone Carpet',
        'url':  'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=800',
        'themes': ['Classic', 'Neo Classic'],
        'price_range': (400, 900),
    },
]

HEADERS = {'User-Agent': 'Mozilla/5.0'}


class Command(BaseCommand):
    help = 'Imports 10 carpet images from Unsplash and adds them to FurnitureItem catalog.'

    def handle(self, *args, **kwargs):
        media_dir = os.path.join(settings.MEDIA_ROOT, 'furniture', 'carpets')
        os.makedirs(media_dir, exist_ok=True)

        living_room, _ = RoomType.objects.get_or_create(name='Living Room')
        total = 0

        for i, carpet in enumerate(CARPETS):
            self.stdout.write(f'Downloading: {carpet["name"]}')
            try:
                resp = requests.get(carpet['url'], headers=HEADERS, timeout=15)
                resp.raise_for_status()
                img_bytes = resp.content

                pil_img = PILImage.open(io.BytesIO(img_bytes)).convert('RGB')
                w, h = pil_img.size
                if w < 200 or h < 200:
                    self.stdout.write(self.style.WARNING('  Too small, skipping'))
                    continue

                buf = io.BytesIO()
                pil_img.save(buf, 'JPEG', quality=88)

                file_name = f'Carpet_{i:04d}.jpg'
                save_path = os.path.join(media_dir, file_name)
                with open(save_path, 'wb') as out:
                    out.write(buf.getvalue())

                price = round(random.uniform(*carpet['price_range']) / 50) * 50

                item = FurnitureItem.objects.create(
                    name=carpet['name'],
                    category='Carpets',
                    price=price,
                    image=f'furniture/carpets/{file_name}',
                )
                item.room_types.add(living_room)
                for theme_name in carpet['themes']:
                    theme, _ = Theme.objects.get_or_create(name=theme_name)
                    item.themes.add(theme)

                total += 1
                self.stdout.write(self.style.SUCCESS(f'  OK — {carpet["name"]} (SAR {price})'))

            except Exception as e:
                self.stdout.write(self.style.ERROR(f'  Failed: {e}'))

        self.stdout.write(f'\nDone — {total} carpets imported.')
