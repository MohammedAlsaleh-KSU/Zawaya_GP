from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Customer, Vendor, Designer

# Customizing the User model display in the admin panel to show roles
class CustomUserAdmin(UserAdmin):
    list_display = ('username', 'email', 'is_customer', 'is_vendor', 'is_designer', 'is_staff')
    
    # Converting to a list resolves the VS Code (Pylance) type warning
    fieldsets = list(UserAdmin.fieldsets) + [
        ('User Roles', {'fields': ('is_customer', 'is_vendor', 'is_designer')}),
    ]

# Register the models to display them in the admin interface
admin.site.register(User, CustomUserAdmin)
admin.site.register(Customer)
admin.site.register(Vendor)
admin.site.register(Designer)