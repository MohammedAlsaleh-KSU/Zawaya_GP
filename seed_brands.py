import os, random
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
import django
django.setup()

from users.models import User, Vendor
from services.models import FurnitureItem

# Store assignments by style
BRANDS = {
    'Classic':     ['Abyat', 'Ashley Furniture', 'High Point City'],
    'Modern':      ['IKEA', 'BoConcept', 'Home Centre'],
    'Neo_Classic': ['Abyat', 'High Point City', 'Pottery Barn'],
}

# Create vendor accounts if they don't exist
all_brands = ['IKEA', 'Abyat', 'Ashley Furniture', 'High Point City', 'BoConcept', 'Home Centre', 'Pottery Barn']
vendor_map = {}

for brand in all_brands:
    username = brand.lower().replace(' ', '_')
    user, _ = User.objects.get_or_create(
        username=username,
        defaults={
            'email': f'{username}@demo.com',
            'is_vendor': True,
        }
    )
    if not user.check_password('demo1234'):
        user.set_password('demo1234')
        user.save()
    vendor, _ = Vendor.objects.get_or_create(user=user, defaults={'company_name': brand})
    if vendor.company_name != brand:
        vendor.company_name = brand
        vendor.save()
    vendor_map[brand] = vendor
    print(f'  Vendor ready: {brand}')

print()

# Assign vendors to furniture by style in filename
updated = 0
for item in FurnitureItem.objects.all():
    image_path = item.image.name  # e.g. furniture/chairs/Classic_Chairs_0033.jpg
    filename = image_path.split('/')[-1]  # Classic_Chairs_0033.jpg

    if filename.startswith('Classic_'):
        style = 'Classic'
    elif filename.startswith('Modern_'):
        style = 'Modern'
    elif filename.startswith('Neo_Classic_'):
        style = 'Neo_Classic'
    else:
        style = random.choice(list(BRANDS.keys()))

    brand_name = random.choice(BRANDS[style])
    item.vendor = vendor_map[brand_name]
    item.save(update_fields=['vendor'])
    updated += 1

print(f'Updated {updated} furniture items with brand vendors')

# Summary
print()
for brand, vendor in vendor_map.items():
    count = FurnitureItem.objects.filter(vendor=vendor).count()
    print(f'  {brand}: {count} items')
