from rest_framework import serializers
from .models import DesignRequest

class DesignRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = DesignRequest
        fields = ['id', 'sketch_image', 'description', 'budget', 'status', 'created_at']
        read_only_fields = ['id', 'status', 'created_at'] # User can't set these manually