from django.contrib import admin

from .models import Product, UploadedImage


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'vendor', 'price', 'product_type')
    list_filter = ('product_type',)
    search_fields = ('name', 'description', 'vendor__company_name')
    raw_id_fields = ('vendor',)


@admin.register(UploadedImage)
class UploadedImageAdmin(admin.ModelAdmin):
    list_display = ('id', 'customer', 'image_type', 'uploaded_at')
    list_filter = ('image_type', 'uploaded_at')
    search_fields = ('customer__user__username',)
    raw_id_fields = ('customer',)
