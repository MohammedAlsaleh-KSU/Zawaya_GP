from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.contrib.auth.models import Group

from .models import User, Customer, Vendor, Designer


@admin.register(User)
class CustomUserAdmin(DjangoUserAdmin):
    list_display = (
        'username', 'email', 'is_customer', 'is_designer', 'is_vendor',
        'is_staff', 'is_superuser',
    )
    list_filter = ('is_customer', 'is_designer', 'is_vendor', 'is_staff', 'is_active')
    search_fields = ('username', 'email', 'first_name', 'last_name')

    fieldsets = list(DjangoUserAdmin.fieldsets) + [
        ('Zawaya roles', {'fields': ('is_customer', 'is_vendor', 'is_designer')}),
    ]


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ('user', 'user_email')
    search_fields = ('user__username', 'user__email')
    raw_id_fields = ('user',)

    @admin.display(description='Email')
    def user_email(self, obj):
        return obj.user.email


@admin.register(Designer)
class DesignerAdmin(admin.ModelAdmin):
    list_display = ('user', 'user_email', 'experience_preview')
    search_fields = ('user__username', 'user__email', 'experience')
    raw_id_fields = ('user',)

    @admin.display(description='Email')
    def user_email(self, obj):
        return obj.user.email

    @admin.display(description='Experience')
    def experience_preview(self, obj):
        text = (obj.experience or '').strip()
        if not text:
            return '—'
        return text[:80] + ('…' if len(text) > 80 else '')


@admin.register(Vendor)
class VendorAdmin(admin.ModelAdmin):
    list_display = ('company_name', 'user', 'user_email')
    search_fields = ('company_name', 'user__username', 'user__email')
    raw_id_fields = ('user',)

    @admin.display(description='Email')
    def user_email(self, obj):
        return obj.user.email
