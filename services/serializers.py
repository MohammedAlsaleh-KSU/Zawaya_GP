from rest_framework import serializers
from .models import DesignRequest, Proposal

class DesignRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = DesignRequest
        fields = ['id', 'sketch_image', 'description', 'budget', 'status', 'created_at']
        read_only_fields = ['id', 'status', 'created_at'] # User can't set these manually
class ProposalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Proposal
        fields = ['id', 'request', 'price', 'expected_time', 'message', 'status']
        read_only_fields = ['id', 'status'] # The designer shouldn't be able to force 'accepted'