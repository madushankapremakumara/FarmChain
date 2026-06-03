from django.contrib import admin
from .models import Sale

@admin.register(Sale)
class SaleAdmin(admin.ModelAdmin):
    list_display = ('id', 'listing', 'buyer', 'farmer', 'final_price', 'quantity_sold', 'sold_at')
    list_filter = ('sold_at', 'listing__crop_name')
    search_fields = ('buyer__username', 'farmer__username', 'listing__crop_name')
    readonly_fields = ('sold_at', 'buyer', 'farmer')