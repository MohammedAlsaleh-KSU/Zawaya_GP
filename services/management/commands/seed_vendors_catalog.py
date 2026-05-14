import random

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from users.models import Vendor
from services.models import FurnitureItem, TileProduct

User = get_user_model()


class Command(BaseCommand):
    help = (
        "Create seed vendor users (10–20) and assign every TileProduct and "
        "FurnitureItem to a random vendor. Re-run to reshuffle assignments."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--count",
            type=int,
            default=15,
            help="Number of seed vendors to ensure exist (clamped 10–20).",
        )
        parser.add_argument(
            "--password",
            type=str,
            default="ZawayaSeed!123",
            help="Password for newly created seed_vendor_* accounts.",
        )

    def handle(self, *args, **options):
        n = options["count"]
        n = max(10, min(20, n))
        password = options["password"]

        for i in range(1, n + 1):
            username = f"seed_vendor_{i:03d}"
            if User.objects.filter(username=username).exists():
                continue
            u = User.objects.create_user(
                username=username,
                email=f"{username}@seed.zawaya.local",
                password=password,
                is_vendor=True,
                is_customer=False,
                is_designer=False,
            )
            v = Vendor.objects.get(user=u)
            v.company_name = f"Seed Supplier {i}"
            v.save(update_fields=["company_name"])
            self.stdout.write(
                self.style.SUCCESS(f"Created vendor user {username} (password: {password})")
            )

        all_vendors = list(Vendor.objects.select_related("user").all())
        if not all_vendors:
            self.stdout.write(self.style.ERROR("No Vendor rows found."))
            return

        seed_pool = [
            v for v in all_vendors if v.user.username.startswith("seed_vendor_")
        ]
        assign_pool = seed_pool if seed_pool else all_vendors

        tiles = list(TileProduct.objects.all())
        for t in tiles:
            v = random.choice(assign_pool)
            t.vendor = v
            t.supplier = v.company_name or v.user.username
            t.save(update_fields=["vendor", "supplier"])

        furniture = list(FurnitureItem.objects.all())
        for f in furniture:
            f.vendor = random.choice(assign_pool)
            f.save(update_fields=["vendor"])

        pool_note = (
            f"{len(assign_pool)} seed supplier account(s)"
            if seed_pool
            else f"{len(assign_pool)} vendor account(s) (no seed_vendor_* rows — used full list)"
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Assigned {len(tiles)} tiles and {len(furniture)} furniture items — pool: {pool_note}."
            )
        )
        self.stdout.write(
            "If you changed tile images, rebuild the similarity index: "
            "python manage.py build_tile_index"
        )
