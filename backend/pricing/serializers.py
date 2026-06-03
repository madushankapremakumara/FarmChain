from rest_framework import serializers
from .models import MarketPrice
from django.utils.timesince import timesince

class MarketPriceSerializer(serializers.ModelSerializer):
    updated_ago = serializers.SerializerMethodField()

    class Meta:
        model = MarketPrice
        fields = ['id', 'crop_name', 'market_location', 'price_per_kg', 'updated_at', 'updated_ago']
        read_only_fields = ['id', 'updated_at', 'updated_ago']

    def get_updated_ago(self, obj):
        return timesince(obj.updated_at) + " ago"

class PriceUpdateSerializer(serializers.Serializer):
    crop_name = serializers.CharField(max_length=100)
    market_location = serializers.CharField(max_length=100)
    price_per_kg = serializers.DecimalField(max_digits=10, decimal_places=2)