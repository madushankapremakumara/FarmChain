from rest_framework import serializers
from .models import Listing

class ListingSerializer(serializers.ModelSerializer):
    age_display = serializers.CharField(read_only=True)
    farmer_location = serializers.SerializerMethodField()

    class Meta:
        model = Listing
        fields = [
            'id', 'farmer', 'farmer_location', 'crop_name', 'quantity_kg',
            'price_per_kg', 'district', 'location_detail', 'image', 'status',
            'created_at', 'updated_at', 'age_display'
        ]
        read_only_fields = ['id', 'farmer', 'created_at', 'updated_at', 'age_display', 'farmer_location']

    def get_farmer_location(self, obj):
        return f"{obj.district}, {obj.location_detail or 'Unknown'}"

    def validate_image(self, value):
        # Only validate size if an image is actually provided
        if value and value.size > 200 * 1024:
            raise serializers.ValidationError("Image must be under 200KB")
        return value

    def create(self, validated_data):
        # Farmer is set by the view, so we don't need to pop it from validated_data here
        # unless it's explicitly passed in the payload (which it shouldn't be)
        return super().create(validated_data)