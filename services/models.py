from django.db import models
from users.models import Customer, Designer
from products.models import Product, UploadedImage

from django.db.models.signals import post_save
from django.dispatch import receiver


# --- Design Request Workflow ---

class DesignRequest(models.Model):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE)
    sketch_image = models.ImageField(upload_to='sketches/', blank=True) # "sketch_image string"
    description = models.TextField()
    budget = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=50, default='open')
    created_at = models.DateTimeField(auto_now_add=True)

class Proposal(models.Model):
    request = models.ForeignKey(DesignRequest, on_delete=models.CASCADE, related_name='proposals')
    designer = models.ForeignKey(Designer, on_delete=models.CASCADE)
    
    price = models.DecimalField(max_digits=12, decimal_places=2)
    expected_time = models.CharField(max_length=100) # "string" in ERD
    message = models.TextField()
    status = models.CharField(max_length=50, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)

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