from django.db import models
from users.models import Customer, Designer, Vendor
from products.models import Product, UploadedImage

from django.db.models.signals import post_save
from django.dispatch import receiver


# --- Design Request Workflow ---

DESIGN_REQUEST_STATUS_CHOICES = [
    ('open', 'Open'),
    ('in_progress', 'In progress'),
    ('delivered', 'Delivered'),
    ('completed', 'Completed'),
    ('disputed', 'Disputed'),
]

PROPOSAL_STATUS_CHOICES = [
    ('pending', 'Pending'),
    ('accepted', 'Accepted'),
    ('rejected', 'Rejected'),
]


class DesignRequest(models.Model):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE)
    sketch_image = models.ImageField(upload_to='sketches/', blank=True) # "sketch_image string"
    description = models.TextField()
    budget = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(
        max_length=32,
        choices=DESIGN_REQUEST_STATUS_CHOICES,
        default='open',
        db_index=True,
    )
    dispute_message = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Request #{self.pk} — {self.get_status_display()}'


class Proposal(models.Model):
    request = models.ForeignKey(DesignRequest, on_delete=models.CASCADE, related_name='proposals')
    designer = models.ForeignKey(Designer, on_delete=models.CASCADE)

    price = models.DecimalField(max_digits=12, decimal_places=2)
    expected_time = models.CharField(max_length=100) # "string" in ERD
    message = models.TextField()
    # How the customer can reach this designer after reviewing the offer
    contact_phone = models.CharField(max_length=32, blank=True, default='')
    contact_email = models.EmailField(blank=True, default='')
    status = models.CharField(
        max_length=32,
        choices=PROPOSAL_STATUS_CHOICES,
        default='pending',
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Proposal #{self.pk} ({self.get_status_display()})'

# --- AI Feature: Tile Matching ---

class AIMatchingTileRequest(models.Model):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE)
    image = models.ForeignKey(UploadedImage, on_delete=models.CASCADE)
    
    style = models.CharField(max_length=100)
    material = models.CharField(max_length=100)

class TileSuggestionResult(models.Model):
    # This acts as the "Result" table linking Request -> Product
    suggestion_request = models.ForeignKey(AIMatchingTileRequest, on_delete=models.CASCADE, related_name='results')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    
    # You might want to store a "confidence score" here later
    match_score = models.FloatField(default=0.0)

# --- AI Feature: Furniture Suggestion ---

class AIFurnitureSuggestionRequest(models.Model):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE)
    image = models.ForeignKey(UploadedImage, on_delete=models.CASCADE)
    
    style = models.CharField(max_length=100)
    budget = models.DecimalField(max_digits=12, decimal_places=2)
    room_type = models.CharField(max_length=100)

class FurnitureSuggestionResult(models.Model):
    suggestion_request = models.ForeignKey(AIFurnitureSuggestionRequest, on_delete=models.CASCADE, related_name='results')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    # --- IKEA Catalog for AI Staging ---

class Theme(models.Model):
    name = models.CharField(max_length=50, unique=True) # e.g., "Classic", "Modern"

    def __str__(self):
        return self.name

class RoomType(models.Model):
    name = models.CharField(max_length=50, unique=True) # e.g., "Living Room"

    def __str__(self):
        return self.name

class FurnitureItem(models.Model):
    vendor = models.ForeignKey(
        Vendor,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='furniture_items',
    )
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=100)
    price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    image = models.ImageField(upload_to='furniture/')
    themes = models.ManyToManyField(Theme, blank=True)
    room_types = models.ManyToManyField(RoomType, blank=True)

    def __str__(self):
        return self.name

# --- AI Feature: Tile Matching Catalog ---

class TileProduct(models.Model):
    """
    One tile in the catalog.
    DINOv2 produces a 768-dim float32 embedding per image.
    We store it as binary so we can rebuild the FAISS index
    at startup without re-running the model every time.
    """
    vendor = models.ForeignKey(
        Vendor,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tile_products',
    )
    name       = models.CharField(max_length=255)
    supplier   = models.CharField(max_length=255, blank=True, default='')
    category   = models.CharField(max_length=100, blank=True, default='')
    color      = models.CharField(max_length=100, blank=True, default='')
    price      = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    image      = models.ImageField(upload_to='tiles/')
    embedding  = models.BinaryField(null=True, blank=True)  # 768-dim DINOv2 float32
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
