import pandas as pd
import os
import random
from django.core.management.base import BaseCommand
from django.core.files import File

# IMPORTANT: Change 'services.models' to your actual app name if it is different
from services.models import FurnitureItem, Theme, RoomType 

class Command(BaseCommand):
    help = 'Imports furniture from CSV and copies local images into the Django media folder.'

    def handle(self, *args, **kwargs):
        # Path to your clean CSV file
        csv_path = 'IKEA_Capstone_Living_Room_Only.csv' 
        
        if not os.path.exists(csv_path):
            self.stdout.write(self.style.ERROR(f"Could not find {csv_path}. Make sure it is in your main project folder."))
            return

        self.stdout.write("Setting up Themes and Room Types...")
        themes = ['Modern', 'Classic', 'Neo Classic']
        rooms = ['Living Room', 'Bedroom']
        
        theme_objs = [Theme.objects.get_or_create(name=t)[0] for t in themes]
        room_objs = [RoomType.objects.get_or_create(name=r)[0] for r in rooms]
        
        self.stdout.write("Reading CSV...")
        df = pd.read_csv(csv_path)
        
        for index, row in df.iterrows():
            item_id = str(row['item_id'])
            name = row['name']
            category = row['category']
            local_image_path = row['link']
            
            # Prevent duplicates if you run the script twice
            if FurnitureItem.objects.filter(item_id=item_id).exists():
                self.stdout.write(f"Skipping [{item_id}] {name} (Already in database)")
                continue
                
            # Double-check the file exists on your computer
            if not pd.isna(local_image_path) and os.path.exists(local_image_path):
                price = row['price'] if not pd.isna(row['price']) else None
                furniture = FurnitureItem(
                    item_id=item_id,
                    name=name,
                    category=category,
                    price=price,
                )
                
                # Open the local file and save it into Django's ImageField
                with open(local_image_path, 'rb') as f:
                    file_name = os.path.basename(local_image_path)
                    # This automatically copies the file to your /media/furniture/ folder
                    furniture.image.save(file_name, File(f), save=False)
                    
                furniture.save()
                
                # Assign random themes and room types for demo purposes
                furniture.themes.add(random.choice(theme_objs))
                furniture.room_types.add(random.choice(room_objs))
                
                self.stdout.write(self.style.SUCCESS(f"Imported: {name}"))
            else:
                self.stdout.write(self.style.WARNING(f"Image not found at {local_image_path}. Skipping..."))
                
        self.stdout.write(self.style.SUCCESS('\nSUCCESS! Database fully populated.'))