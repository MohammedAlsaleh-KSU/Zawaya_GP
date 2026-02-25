from django.db import models
from django.contrib.auth.models import AbstractUser
from django.db.models.signals import post_save
from django.dispatch import receiver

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


# --- Signals to handle automatic profile creation for new users ---

@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    """
    This signal ensures that whenever a new User is created, 
    a corresponding Customer, Designer, or Vendor profile is also created.
    """
    if created:
        if instance.is_customer:
            # Create a profile in the Customer table
            Customer.objects.create(user=instance)
            
        elif instance.is_designer:
            # Create a profile in the Designer table
            Designer.objects.create(user=instance)
            
        elif instance.is_vendor:
            # Create a profile in the Vendor table
            Vendor.objects.create(user=instance)