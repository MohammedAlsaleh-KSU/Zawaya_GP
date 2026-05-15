from rest_framework import serializers
from .models import DesignRequest, Proposal


class ProposalSerializer(serializers.ModelSerializer):
    designer_id = serializers.SerializerMethodField(read_only=True)
    designer_username = serializers.SerializerMethodField(read_only=True)
    request_status = serializers.CharField(source='request.status', read_only=True)
    request_description = serializers.CharField(
        source='request.description', read_only=True,
    )

    class Meta:
        model = Proposal
        fields = [
            'id', 'request', 'request_status', 'request_description',
            'designer_id', 'designer_username',
            'price', 'expected_time', 'message',
            'contact_phone', 'contact_email', 'status',
        ]
        read_only_fields = [
            'id', 'status', 'designer_id', 'designer_username',
            'request_status', 'request_description',
        ]
        extra_kwargs = {
            'contact_phone': {'required': True, 'trim_whitespace': True},
            'contact_email': {'required': True, 'trim_whitespace': True},
        }

    def get_designer_id(self, obj):
        return obj.designer.user_id if obj.designer else None

    def get_designer_username(self, obj):
        return obj.designer.user.username if obj.designer else None


class DesignRequestSerializer(serializers.ModelSerializer):
    proposals = ProposalSerializer(many=True, read_only=True)

    class Meta:
        model = DesignRequest
        fields = [
            'id', 'sketch_image', 'description', 'budget', 'status',
            'dispute_message', 'created_at', 'proposals',
        ]
        read_only_fields = ['id', 'status', 'dispute_message', 'created_at']