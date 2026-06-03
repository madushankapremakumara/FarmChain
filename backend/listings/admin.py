from django.contrib import admin
from .models import Listing

@admin.register(Listing)
class ListingAdmin(admin.ModelAdmin):
    list_display = ('id', 'crop_name', 'quantity_kg', 'price_per_kg', 'district', 'status', 'farmer', 'created_at')
    list_filter = ('status', 'crop_name', 'district', 'created_at')
    search_fields = ('crop_name', 'farmer__username', 'location_detail')
    readonly_fields = ('created_at', 'updated_at')
    actions = ['mark_as_sold', 'mark_as_removed']

    def mark_as_sold(self, request, queryset):
        queryset.update(status='sold')
    def mark_as_removed(self, request, queryset):
        queryset.update(status='removed')
    mark_as_sold.short_description = "Mark selected as Sold"
    mark_as_removed.short_description = "Mark selected as Removed"