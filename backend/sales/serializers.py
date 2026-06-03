from rest_framework import serializers
from .models import Sale
from chat.models import ContactRequest


class SaleSerializer(serializers.ModelSerializer):
    # Enriched fields for frontend display
    crop_name = serializers.CharField(source='listing.crop_name', read_only=True)
    buyer_name = serializers.CharField(source='buyer.username', read_only=True)
    farmer_name = serializers.CharField(source='farmer.username', read_only=True)
    district = serializers.CharField(source='listing.district', read_only=True)
    location_detail = serializers.CharField(source='listing.location_detail', read_only=True)

    # ✅ Computed total value
    total_value = serializers.SerializerMethodField()

    class Meta:
        model = Sale
        fields = [
            'id', 'listing', 'crop_name',
            'buyer', 'buyer_name',
            'farmer', 'farmer_name',
            'district', 'location_detail',
            'final_price', 'quantity_sold',
            'sold_at', 'payment_status',
            'total_value'  # ✅ Added
        ]
        read_only_fields = ['id', 'sold_at', 'total_value', 'crop_name', 'buyer_name', 'farmer_name', 'district',
                            'location_detail']

    def get_total_value(self, obj):
        # Return pre-computed value or calculate on the fly
        return float(obj.total_value) if obj.total_value else float(obj.final_price * obj.quantity_sold)

    def validate(self, data):
        request = self.context.get('request')
        listing = data.get('listing')

        if listing.status != 'active':
            raise serializers.ValidationError({"listing": "Listing is not active."})

        contact_req = ContactRequest.objects.filter(
            listing=listing, status='approved'
        ).select_related('buyer', 'farmer').first()

        if not contact_req:
            raise serializers.ValidationError({"listing": "No approved chat exists for this listing."})
        if request.user not in [contact_req.buyer, contact_req.farmer]:
            raise serializers.ValidationError({"listing": "Only approved participants can log a sale."})
        if data.get('quantity_sold', 0) > listing.quantity_kg:
            raise serializers.ValidationError({"quantity_sold": "Exceeds available quantity."})

        # ✅ Prevent duplicate sales
        if Sale.objects.filter(listing=listing).exists():
            raise serializers.ValidationError({"listing": "Sale already recorded for this listing."})

        self._contact_req = contact_req
        return data

    def create(self, validated_data):
        validated_data['buyer'] = self._contact_req.buyer
        validated_data['farmer'] = self._contact_req.farmer
        validated_data['payment_status'] = 'completed'  # Default to completed

        # Mark listing sold
        listing = validated_data['listing']
        listing.status = 'sold'
        listing.save(update_fields=['status'])

        sale = super().create(validated_data)

        # Trigger notifications for both the buyer and farmer
        try:
            from notifications.utils import notify
            crop_name = listing.crop_name
            qty = validated_data['quantity_sold']
            
            buyer_msg = f"Your purchase of {qty}kg of {crop_name} from farmer {sale.farmer.username} has been logged successfully."
            notify(sale.buyer, 'sale', "Purchase Logged", buyer_msg)
            
            farmer_msg = f"Your sale of {qty}kg of {crop_name} to buyer {sale.buyer.username} has been logged successfully."
            notify(sale.farmer, 'sale', "Sale Completed", farmer_msg)
        except Exception as e:
            pass

        return sale