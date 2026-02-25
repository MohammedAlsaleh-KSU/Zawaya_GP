from rest_framework import serializers
from .models import User

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'is_customer', 'is_designer', 'is_vendor']

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'is_customer', 'is_designer', 'is_vendor']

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
            
        return data

    def create(self, validated_data):
        # We use create_user to handle password hashing automatically
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            is_customer=validated_data.get('is_customer', False),
            is_designer=validated_data.get('is_designer', False),
            is_vendor=validated_data.get('is_vendor', False),
        )
        return user