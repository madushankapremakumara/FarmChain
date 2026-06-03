from django.contrib import admin
from .models import MarketPrice

@admin.register(MarketPrice)
class MarketPriceAdmin(admin.ModelAdmin):
    list_display = ('crop_name', 'market_location', 'price_per_kg', 'updated_by', 'updated_at')
    list_filter = ('market_location', 'crop_name', 'updated_at')
    search_fields = ('crop_name', 'market_location')
    readonly_fields = ('updated_at',)