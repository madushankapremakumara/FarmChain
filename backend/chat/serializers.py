from rest_framework import serializers
from .models import ContactRequest, Message, SupportMessage, ChatImage
from listings.models import Listing

class ContactRequestSerializer(serializers.ModelSerializer):
    listing_crop = serializers.CharField(source='listing.crop_name', read_only=True)
    buyer_name = serializers.CharField(source='buyer.username', read_only=True)
    farmer_name = serializers.CharField(source='farmer.username', read_only=True)

    class Meta:
        model = ContactRequest
        fields = ['id', 'buyer', 'buyer_name', 'farmer', 'farmer_name', 'listing', 'listing_crop', 'status', 'requested_at', 'responded_at']
        # Remove 'farmer' and 'buyer' from read_only if we want to accept them in POST, 
        # BUT best practice is to only accept 'listing' and set buyer/farmer in View.
        # Let's stick to accepting 'listing' only and setting others in View for security.
        read_only_fields = ['id', 'buyer', 'farmer', 'status', 'requested_at', 'responded_at', 'buyer_name', 'farmer_name', 'listing_crop']

    def validate(self, data):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            raise serializers.ValidationError("Authentication required.")
            
        if request.user.role != 'buyer':
            raise serializers.ValidationError("Only buyers can request contact.")
        
        # 'listing' is the only field expected from input
        listing = data.get('listing')
        if not listing:
            raise serializers.ValidationError("Listing ID is required.")

        if listing.status != 'active':
            raise serializers.ValidationError("Listing is no longer active.")
        
        # Check if request already exists
        if ContactRequest.objects.filter(
            buyer=request.user, 
            farmer=listing.farmer, 
            listing=listing, 
            status='pending'
        ).exists():
            raise serializers.ValidationError("Request already exists.")
            
        return data

    def create(self, validated_data):
        request = self.context['request']
        listing = validated_data['listing']
        
        # Create the request with correct associations
        req = ContactRequest.objects.create(
            buyer=request.user,
            farmer=listing.farmer,
            listing=listing,
            status='pending'
        )
        
        # Trigger notification to the farmer
        try:
            from notifications.utils import notify
            notify(
                user=listing.farmer,
                notif_type='request',
                title="New Contact Request",
                message=f"Buyer {request.user.username} has requested contact for listing {listing.crop_name}."
            )
        except Exception as e:
            pass
            
        return req

class ChatImageSerializer(serializers.ModelSerializer):
    """Serializer for chat images"""
    image_url = serializers.SerializerMethodField()
    
    class Meta:
        model = ChatImage
        fields = ['id', 'image', 'image_url', 'uploaded_at', 'file_size', 'original_filename']
        read_only_fields = ['id', 'uploaded_at', 'file_size']
    
    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return None

class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.username', read_only=True)
    images = ChatImageSerializer(many=True, read_only=True)
    
    class Meta:
        model = Message
        fields = [
            'id', 'contact_request', 'sender', 'sender_name', 
            'content', 'message_type', 'timestamp', 'is_read',
            'final_price_amount', 'quantity', 'final_price_status',
            'payment_tracking_id', 'payment_status', 'images'
        ]
        read_only_fields = ['id', 'timestamp', 'sender', 'contact_request']

class SupportMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.username', read_only=True)
    recipient_name = serializers.CharField(source='recipient.username', read_only=True)

    class Meta:
        model = SupportMessage
        fields = [
            'id', 'sender', 'sender_name', 'sender_role',
            'recipient', 'recipient_name', 'content', 
            'timestamp', 'is_read'
        ]
        read_only_fields = ['id', 'timestamp', 'is_read', 'sender_name', 'recipient_name']