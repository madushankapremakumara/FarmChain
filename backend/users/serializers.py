from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth import get_user_model

User = get_user_model()

class UserRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = [
            'username', 'password', 'password_confirm', 
            'email', 'first_name', 'last_name',
            'role', 'phone', 'province', 'district', 'location', 'preferred_language'
        ]
        extra_kwargs = {
            'phone': {'required': False, 'allow_blank': True},
            'province': {'required': True},
            'district': {'required': True},
            'location': {'required': True},
            'email': {'required': True},
            'first_name': {'required': True},
            'last_name': {'required': True},
        }

    def validate(self, data):
        # Check if passwords match
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        
        # Remove password_confirm from validated data so it doesn't try to save it to DB
        data.pop('password_confirm')
        
        return data

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            password=validated_data['password'],
            email=validated_data.get('email', ''),
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            role=validated_data['role'],
            phone=validated_data.get('phone'),
            province=validated_data['province'],
            district=validated_data['district'],
            location=validated_data['location'],
            preferred_language=validated_data.get('preferred_language', 'en')
        )
        return user

class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        # Added email, first_name, last_name to allow viewing and updating
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'role', 'phone', 'province', 'district', 'location', 
            'preferred_language', 'is_verified', 'is_blocked'
        ]
        read_only_fields = ['id', 'username', 'role', 'is_verified', 'is_blocked']

class AdminUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'phone', 'province', 'district', 'location', 'is_verified', 'is_blocked', 'date_joined']