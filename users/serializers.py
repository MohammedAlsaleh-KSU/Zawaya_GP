from django.db import transaction
from rest_framework import serializers
from .models import User, Designer, Vendor

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'is_customer', 'is_designer', 'is_vendor']

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    company_name = serializers.CharField(
        write_only=True, required=False, allow_blank=True, max_length=255,
    )

    class Meta:
        model = User
        fields = [
            'username', 'email', 'password', 'is_customer', 'is_designer',
            'is_vendor', 'company_name',
        ]

    # --- Added Validation Logic ---
    def validate(self, data):
        """
        Ensure the user selects at least one role during registration.
        """
        # Get the role flags from the input data, default to False if missing
        is_customer = data.get('is_customer', False)
        is_designer = data.get('is_designer', False)
        is_vendor = data.get('is_vendor', False)

        # Logical check: At least one must be True
        if not (is_customer or is_designer or is_vendor):
            raise serializers.ValidationError(
                "Registration failed: You must choose a role (Customer, Designer, or Vendor)."
            )

        if is_vendor and not (data.get('company_name') or '').strip():
            raise serializers.ValidationError(
                {'company_name': 'Company name is required for vendor accounts.'}
            )

        return data

    def create(self, validated_data):
        company_name = (validated_data.pop('company_name', None) or '').strip()
        is_vendor = validated_data.get('is_vendor', False)
        with transaction.atomic():
            user = User.objects.create_user(
                username=validated_data['username'],
                email=validated_data.get('email', ''),
                password=validated_data['password'],
                is_customer=validated_data.get('is_customer', False),
                is_designer=validated_data.get('is_designer', False),
                is_vendor=is_vendor,
            )
            if is_vendor:
                Vendor.objects.filter(user=user).update(
                    company_name=company_name or user.username,
                )
        return user


class ProfileSerializer(serializers.ModelSerializer):
    experience = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email',
            'is_customer', 'is_designer', 'is_vendor',
            'experience', 'company_name',
        ]
        read_only_fields = [
            'id', 'username', 'email',
            'is_customer', 'is_designer', 'is_vendor',
        ]

    def validate(self, attrs):
        user = getattr(self, 'instance', None)
        if user is None:
            return attrs
        if 'experience' in attrs and not user.is_designer:
            raise serializers.ValidationError(
                {'experience': 'Only designers can update experience.'}
            )
        if 'company_name' in attrs and not user.is_vendor:
            raise serializers.ValidationError(
                {'company_name': 'Only vendors can update company_name.'}
            )
        return attrs

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['experience'] = None
        data['company_name'] = None

        if instance.is_designer:
            designer_profile = Designer.objects.filter(user=instance).first()
            if designer_profile:
                data['experience'] = designer_profile.experience

        if instance.is_vendor:
            vendor_profile = Vendor.objects.filter(user=instance).first()
            if vendor_profile:
                data['company_name'] = vendor_profile.company_name

        return data

    def update(self, instance, validated_data):
        experience = validated_data.pop('experience', None)
        company_name = validated_data.pop('company_name', None)

        with transaction.atomic():
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            instance.save()

            if experience is not None:
                Designer.objects.update_or_create(
                    user=instance,
                    defaults={'experience': experience},
                )

            if company_name is not None:
                Vendor.objects.update_or_create(
                    user=instance,
                    defaults={'company_name': company_name},
                )

        return instance


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password = serializers.CharField(write_only=True, min_length=8, trim_whitespace=False)
    new_password_confirm = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_current_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Your current password is incorrect.')
        return value

    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({
                'new_password_confirm': 'New passwords do not match.',
            })
        if attrs['current_password'] == attrs['new_password']:
            raise serializers.ValidationError({
                'new_password': 'Choose a password different from your current one.',
            })
        return attrs

    def save(self, **kwargs):
        user = self.context['request'].user
        user.set_password(self.validated_data['new_password'])
        user.save(update_fields=['password'])
        return user