from django.db import models
from django.contrib.auth.models import AbstractUser

# a custom user to handle the login/auth for everyone
class User(AbstractUser):
    is_customer = models.BooleanField(default=False)
    is_designer = models.BooleanField(default=False)
    is_vendor = models.BooleanField(default=False)

class Customer(models.Model):
    # Links to the secure login info
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True)
    # Name and Email are already in 'user', but we can access them via user.first_name etc.
    
    def __str__(self):
        return self.user.username

class Vendor(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True)
    company_name = models.CharField(max_length=255)  
    
    def __str__(self):
        return self.company_name

class Designer(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True)
    experience = models.TextField()  

    def __str__(self):
        return self.user.username
