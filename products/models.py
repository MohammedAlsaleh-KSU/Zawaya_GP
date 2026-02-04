from django.db import models
from users.models import Vendor, Customer

class Product(models.Model):
    # "product_id" is created automatically as 'id'
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name='products')
    
    name = models.CharField(max_length=255)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    image = models.ImageField(upload_to='products/') # "image string" in ERD
    product_type = models.CharField(max_length=100)  # "type" in ERD (reserved word)
    features = models.TextField()
    
    def __str__(self):
        return self.name

class UploadedImage(models.Model):
    # "image_id" is created automatically as 'id'
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name='images')
    
    image_path = models.ImageField(upload_to='uploads/') # "image_path string"
    image_type = models.CharField(max_length=50) # e.g., "room", "sketch"
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Image {self.id} by {self.customer}"