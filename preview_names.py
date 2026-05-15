import os, re
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

import django
django.setup()

from services.models import FurnitureItem

BRAND_PREFIXES = [
    r'Amazon Brand\s*[–-]\s*Rivet\s*',
    r'Amazon Brand\s*[–-]\s*Ravenna Home\s*',
    r'Amazon Brand\s*[–-]\s*Stone & Beam\s*',
    r'Amazon Brand\s*[–-]\s*Alkove\s*',
    r'Amazon Brand\s*[–-]\s*Movian\s*',
    r'Amazon Brand\s*[–-]\s*',
    r'AmazonBasics\s*',
    r'Stone & Beam\s*',
    r'Strathwood\s*',
]

PRODUCT_LINES = [
    r'Bristol\s*', r'Rylee\s*', r'Boundary\s*', r'Amber\s*',
    r'Angela\s*', r'Parker\s*', r'Jessica\s*', r'Hughes\s*',
    r'Grand Isle\s*', r'Sanibel\s*', r'Martin\s*', r'Falkner\s*',
    r'Whidbey\s*', r'King Street\s*', r'Hayes\s*',
]

TRIM_PATTERNS = [
    r',\s*\d+[\w\s]*Finish.*',
    r',\s*(Walnut|Oak|White|Black|Gray|Grey|Brown|Natural|Gold|Silver|Espresso|Pine|Antique|Mixed|Glass).*',
    r'\s+\d+[\.\d]*\s*["\']?\s*[WHwh].*',
    r',?\s*\d+-[Ii]nch.*',
    r'\s+\d+\s*[Ii]nch.*',
    r',?\s*Seats\s*\d+.*',
    r'\s+\d+[\.\d]*\s*x\s*\d+.*',
]

def clean_name(name):
    name = name.strip()
    for p in BRAND_PREFIXES:
        name = re.sub(p, '', name, flags=re.IGNORECASE).strip()
    for p in PRODUCT_LINES:
        name = re.sub(r'^' + p, '', name, flags=re.IGNORECASE).strip()
    for p in TRIM_PATTERNS:
        name = re.sub(p, '', name, flags=re.IGNORECASE).strip()
    name = re.sub(r'\s+', ' ', name).strip().strip(',').strip()
    return name

tables = FurnitureItem.objects.filter(image__icontains='tables/')
for t in tables:
    print("BEFORE: " + t.name[:80])
    print("AFTER:  " + clean_name(t.name))
    print()
