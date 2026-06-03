from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import MultiPartParser, FormParser
from django.utils import timezone
from django.db.models import Q
from django.core.files.storage import default_storage
from .models import ContactRequest, Message, SupportMessage, ChatImage
from .serializers import ContactRequestSerializer, MessageSerializer, SupportMessageSerializer, ChatImageSerializer
from users.models import User
from listings.models import Listing
from sales.models import Sale
import uuid

class IsAdminUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'

class IsBuyer(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and getattr(request.user, 'role', None) == 'buyer'

class IsFarmer(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and getattr(request.user, 'role', None) == 'farmer'

class RequestContactView(generics.CreateAPIView):
    serializer_class = ContactRequestSerializer
    permission_classes = [permissions.IsAuthenticated, IsBuyer]

    # No need to override perform_create if serializer handles it, 
    # but ensure context is passed (DRF does this by default).

class MyContactRequestsView(generics.ListAPIView):
    serializer_class = ContactRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return ContactRequest.objects.filter(
            Q(farmer=user) | Q(buyer=user)
        ).order_by('-requested_at')
    
    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

class RespondToRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsFarmer]

    def patch(self, request, request_id, *args, **kwargs):
        try:
            req = ContactRequest.objects.get(id=request_id, farmer=request.user, status='pending')
            action = request.data.get('action') # Ensure frontend sends 'action'
            if action not in ['approved', 'declined']:
                return Response({"error": "Invalid action"}, status=status.HTTP_400_BAD_REQUEST)
            
            req.status = action
            req.responded_at = timezone.now()
            req.save()
            
            # Notify the buyer of the response
            from notifications.utils import notify
            notif_title = f"Contact Request {action.capitalize()}"
            notif_msg = f"Your contact request for listing {req.listing.crop_name} was {action} by the farmer."
            notify(req.buyer, 'request', notif_title, notif_msg)
            
            return Response(ContactRequestSerializer(req).data)
        except ContactRequest.DoesNotExist:
            return Response({"error": "Not found or already responded"}, status=status.HTTP_404_NOT_FOUND)

class ChatMessagesView(generics.ListCreateAPIView):
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        req_id = self.kwargs['request_id']
        try:
            req = ContactRequest.objects.get(id=req_id)
            if self.request.user != req.buyer and self.request.user != req.farmer and not self.request.user.is_staff:
                raise PermissionDenied("You are not part of this chat.")
            return Message.objects.filter(contact_request_id=req_id).order_by('timestamp')
        except ContactRequest.DoesNotExist:
            return Message.objects.none()

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        req_id = self.kwargs['request_id']
        try:
            req = ContactRequest.objects.get(id=req_id, status='approved')
            if req.buyer != self.request.user and req.farmer != self.request.user:
                raise PermissionDenied("You are not part of this chat.")
            message = serializer.save(contact_request=req, sender=self.request.user)
            
            # Handle image uploads if present
            images = self.request.FILES.getlist('images')
            for img in images:
                ChatImage.objects.create(
                    message=message,
                    image=img,
                    file_size=img.size,
                    original_filename=img.name
                )
        except ContactRequest.DoesNotExist:
            raise PermissionDenied("Chat not approved or not found.")


class ImageUploadView(APIView):
    """Upload image for chat - uses compressorjs on frontend"""
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    def post(self, request, request_id):
        try:
            req = ContactRequest.objects.get(id=request_id, status='approved')
            if req.buyer != request.user and req.farmer != request.user:
                raise PermissionDenied("You are not part of this chat.")
            
            image_file = request.FILES.get('image')
            if not image_file:
                return Response({"error": "No image provided"}, status=status.HTTP_400_BAD_REQUEST)
            
            # Create a text message to attach the image to
            message = Message.objects.create(
                contact_request=req,
                sender=request.user,
                content="",  # Empty for image-only messages
                message_type='image'
            )
            
            # Save the image
            chat_image = ChatImage.objects.create(
                message=message,
                image=image_file,
                file_size=image_file.size,
                original_filename=image_file.name
            )
            
            # Trigger notification
            from notifications.utils import notify
            other_user = req.farmer if request.user == req.buyer else req.buyer
            notify(
                user=other_user,
                notif_type='message',
                title="New Image",
                message=f"{request.user.username} sent an image"
            )
            
            return Response(MessageSerializer(message, context={'request': request}).data, status=status.HTTP_201_CREATED)
            
        except ContactRequest.DoesNotExist:
            raise PermissionDenied("Chat not approved or not found.")


class FinalPriceOfferView(APIView):
    """Send a final price offer with accept/decline buttons"""
    permission_classes = [permissions.IsAuthenticated, IsFarmer]
    
    def post(self, request, request_id):
        try:
            req = ContactRequest.objects.get(id=request_id, status='approved')
            if req.farmer != request.user:
                raise PermissionDenied("Only the farmer can send final price offers.")
            
            final_price = request.data.get('final_price')
            quantity = request.data.get('quantity')
            description = request.data.get('description', f'Final offer: {quantity}kg at LKR {final_price}/kg')
            
            if not final_price or not quantity:
                return Response({"error": "final_price and quantity are required"}, status=status.HTTP_400_BAD_REQUEST)
            
            message = Message.objects.create(
                contact_request=req,
                sender=request.user,
                content=description,
                message_type='final_price',
                final_price_amount=final_price,
                quantity=quantity,
                final_price_status='pending'
            )
            
            # Notify buyer
            from notifications.utils import notify
            notify(
                user=req.buyer,
                notif_type='message',
                title="Final Price Offer",
                message=f"Farmer sent a final price offer: LKR {final_price}/kg for {quantity}kg"
            )
            
            return Response(MessageSerializer(message).data, status=status.HTTP_201_CREATED)
            
        except ContactRequest.DoesNotExist:
            return Response({"error": "Request not found"}, status=status.HTTP_404_NOT_FOUND)


class RespondToFinalPriceView(APIView):
    """Buyer responds to final price offer (accept/decline)"""
    permission_classes = [permissions.IsAuthenticated, IsBuyer]
    
    def patch(self, request, message_id):
        try:
            message = Message.objects.get(
                id=message_id,
                message_type='final_price',
                final_price_status='pending'
            )
            
            req = message.contact_request
            if req.buyer != request.user:
                raise PermissionDenied("Only the buyer can respond to final price offers.")
            
            action = request.data.get('action')
            if action not in ['accepted', 'declined']:
                return Response({"error": "Invalid action"}, status=status.HTTP_400_BAD_REQUEST)
            
            message.final_price_status = action
            message.save()
            
            if action == 'accepted':
                # Generate mock payment tracking ID
                payment_id = f"PAY-{uuid.uuid4().hex[:12].upper()}"
                message.payment_tracking_id = payment_id
                message.payment_status = 'pending'
                message.save()
                
                # Notify farmer
                from notifications.utils import notify
                notify(
                    user=req.farmer,
                    notif_type='sale',
                    title="Payment Initiated",
                    message=f"Buyer accepted your offer. Payment tracking: {payment_id}"
                )
            
            return Response(MessageSerializer(message).data)
            
        except Message.DoesNotExist:
            return Response({"error": "Message not found or already responded"}, status=status.HTTP_404_NOT_FOUND)


class ProcessPaymentView(APIView):
    """Mock payment processing endpoint"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, message_id):
        try:
            message = Message.objects.get(
                id=message_id,
                message_type='final_price',
                final_price_status='accepted',
                payment_status__in=['pending', 'processing']
            )
            
            req = message.contact_request
            # Only buyer who accepted can process payment
            if req.buyer != request.user:
                raise PermissionDenied("Not authorized to process this payment.")
            
            # Simulate payment processing
            message.payment_status = 'processing'
            message.save()
            
            # In real implementation, this would call payment gateway API
            # For mock, we'll just complete it after a short delay simulation
            message.payment_status = 'completed'
            message.save()
            
            # Create the sale record
            listing = req.listing
            total_amount = message.final_price_amount * message.quantity
            
            sale = Sale.objects.create(
                listing=listing,
                buyer=req.buyer,
                farmer=req.farmer,
                final_price=message.final_price_amount,
                quantity_sold=message.quantity,
                payment_status='completed'
            )
            
            # Mark listing as sold
            listing.status = 'sold'
            listing.save()
            
            # Update farmer's wallet balance
            from users.models import User
            farmer = User.objects.get(id=req.farmer.id)
            farmer.wallet_balance += total_amount
            farmer.save()
            
            # Delete chat messages but keep sale record
            Message.objects.filter(contact_request=req).delete()
            req.delete()  # Delete the contact request too
            
            # Notify both parties
            from notifications.utils import notify
            notify(
                user=req.farmer,
                notif_type='sale',
                title="Sale Completed!",
                message=f"Your listing '{listing.crop_name}' was sold to {req.buyer.username}. LKR {total_amount} added to your wallet."
            )
            notify(
                user=req.buyer,
                notif_type='sale',
                title="Purchase Completed!",
                message=f"You successfully purchased '{listing.crop_name}' from {req.farmer.username} for LKR {total_amount}."
            )
            
            return Response({
                "status": "completed",
                "sale_id": sale.id,
                "tracking_id": message.payment_tracking_id,
                "farmer_wallet_updated": float(farmer.wallet_balance)
            })
            
        except Message.DoesNotExist:
            return Response({"error": "Message not found or invalid state"}, status=status.HTTP_404_NOT_FOUND)
        except User.DoesNotExist:
            return Response({"error": "Farmer not found"}, status=status.HTTP_404_NOT_FOUND)
        
class SupportChatHistoryView(generics.ListAPIView):
    """Get chat history between admin and a specific user"""
    serializer_class = SupportMessageSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]

    def get_queryset(self):
        user_id = self.kwargs['user_id']
        # Load support messages between this specific user and any admin (collaborative view)
        return SupportMessage.objects.filter(
            Q(sender_id=user_id, recipient__role='admin') |
            Q(sender__role='admin', recipient_id=user_id)
        ).order_by('timestamp')
    
class SupportChatSendView(APIView):
    """Send a support message from admin to user"""
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]

    def post(self, request, *args, **kwargs):
        recipient_id = request.data.get('recipient_id')
        content = request.data.get('content')
        
        if not recipient_id or not content:
            return Response(
                {"error": "recipient_id and content are required"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Verify recipient exists and is not blocked
        try:
            recipient = User.objects.get(id=recipient_id)
            if recipient.is_blocked:
                return Response(
                    {"error": "Cannot message blocked user"}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
        except User.DoesNotExist:
            return Response(
                {"error": "User not found"}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Create message
        message = SupportMessage.objects.create(
            sender=request.user,
            recipient=recipient,
            content=content,
            sender_role='admin'
        )
        
        return Response(SupportMessageSerializer(message).data, status=status.HTTP_201_CREATED)
    
class SupportMarkReadView(APIView):
    """Mark support messages as read"""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, *args, **kwargs):
        message_id = request.data.get('message_id')
        if not message_id:
            return Response(
                {"error": "message_id is required"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            message = SupportMessage.objects.get(id=message_id)
            # Only allow marking your own received messages
            if message.recipient != request.user:
                return Response(
                    {"error": "Not authorized"}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            message.is_read = True
            message.save()
            return Response({"status": "marked as read"})
        except SupportMessage.DoesNotExist:
            return Response(
                {"error": "Message not found"}, 
                status=status.HTTP_404_NOT_FOUND
            )