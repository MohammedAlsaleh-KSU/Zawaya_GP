import os
from django.core.management.base import BaseCommand
from django.conf import settings
from services.models import FurnitureItem, RoomType


class Command(BaseCommand):
    help = 'Generates an HTML gallery of all Living Room furniture images for review.'

    def handle(self, *args, **kwargs):
        living_room = RoomType.objects.filter(name='Living Room').first()
        if not living_room:
            self.stdout.write(self.style.ERROR('No "Living Room" room type found.'))
            return

        items = FurnitureItem.objects.filter(room_types=living_room).order_by('category', 'name')
        self.stdout.write(f'Found {items.count()} items. Building gallery...')

        rows = []
        current_category = None
        for item in items:
            if item.category != current_category:
                current_category = item.category
                rows.append(f'<h2 style="width:100%;margin:32px 0 12px;color:#333;border-bottom:2px solid #ddd;padding-bottom:8px">{current_category}</h2>')

            img_path = os.path.join(settings.MEDIA_ROOT, str(item.image)) if item.image else ''
            img_src = img_path.replace('\\', '/') if os.path.exists(img_path) else ''

            price_str = f'SAR {item.price:.0f}' if item.price else 'No price'
            rows.append(f'''
            <div style="width:200px;background:#fff;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08)">
                <img src="file:///{img_src}" style="width:200px;height:160px;object-fit:cover;display:block" onerror="this.style.background='#eee';this.alt='Missing'">
                <div style="padding:8px">
                    <div style="font-weight:600;font-size:13px;color:#111">{item.name}</div>
                    <div style="font-size:11px;color:#888;margin-top:2px">{item.category}</div>
                    <div style="font-size:12px;color:#e47911;margin-top:4px">{price_str}</div>
                    <div style="font-size:10px;color:#bbb;margin-top:2px">ID: {item.item_id}</div>
                </div>
            </div>''')

        html = f'''<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Living Room Furniture Review</title>
    <style>body{{font-family:sans-serif;background:#f5f5f5;padding:24px;margin:0}}</style>
</head>
<body>
    <h1 style="color:#111">Living Room Furniture — {items.count()} items</h1>
    <p style="color:#666">Review each item. Note the <b>Item ID</b> of any bad images so you can delete them.</p>
    <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start">
        {''.join(rows)}
    </div>
</body>
</html>'''

        output_path = os.path.join(settings.BASE_DIR, 'furniture_gallery.html')
        with open(output_path, 'w', encoding='utf-8') as f:
            f.write(html)

        self.stdout.write(self.style.SUCCESS(f'\nGallery saved to: {output_path}'))
        self.stdout.write('Open it in your browser (Chrome/Edge works best for local file images).')
