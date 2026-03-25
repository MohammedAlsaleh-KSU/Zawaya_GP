from rest_framework import serializers
from .models import DesignRequest, Proposal


class ProposalSerializer(serializers.ModelSerializer):
    designer_id = serializers.SerializerMethodField(read_only=True)
    designer_username = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Proposal
        fields = [
            'id', 'request', 'designer_id', 'designer_username',
            'price', 'expected_time', 'message', 'status',
        ]
        read_only_fields = ['id', 'status', 'designer_id', 'designer_username']

    def get_designer_id(self, obj):
        return obj.designer.user_id if obj.designer else None

    def get_designer_username(self, obj):
        return obj.designer.user.username if obj.designer else None


class DesignRequestSerializer(serializers.ModelSerializer):
    proposals = ProposalSerializer(many=True, read_only=True)

    class Meta:
        model = DesignRequest
        fields = ['id', 'sketch_image', 'description', 'budget', 'status', 'created_at', 'proposals']
        read_only_fields = ['id', 'status', 'created_at']