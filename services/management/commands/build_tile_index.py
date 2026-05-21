"""
Builds the tile similarity index from all TileProduct images in the DB.

Run this:
  1. After importing tiles into the DB
  2. Whenever you add new tiles

Usage:
  python manage.py build_tile_index
  TILE_GPU=1 python manage.py build_tile_index   # Windows: $env:TILE_GPU=1; ...
"""

from django.core.management.base import BaseCommand
from services.tile_engine import build_index
from services.models import TileProduct


class Command(BaseCommand):
    help = 'Embeds all TileProduct images with DINOv2 and builds the similarity index.'

    def handle(self, *args, **options):
        count = TileProduct.objects.count()
        if count == 0:
            self.stdout.write(self.style.ERROR(
                'No tiles in DB. Run import_tiles first.'
            ))
            return

        self.stdout.write(f'Found {count} tiles. Building index...')
        self.stdout.write('(First run downloads DINOv2 ~330MB — subsequent runs are instant)\n')

        build_index()

        self.stdout.write(self.style.SUCCESS(
            f'\nIndex built successfully for {count} tiles.'
        ))
        self.stdout.write('You can now use POST /api/services/tile-match/')
