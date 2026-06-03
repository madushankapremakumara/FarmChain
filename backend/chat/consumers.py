# chat/consumers.py
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from .models import Message, ContactRequest, ChatImage
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.core.files.base import ContentFile
import base64
import re

User = get_user_model()

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.request_id = self.scope["url_route"]["kwargs"]["request_id"]
        self.user = self.scope["user"]

        if not self.user or not self.user.is_authenticated:
            print("WebSocket connection rejected: User not authenticated")
            await self.close()
            return

        # Check if the user is an approved participant
        is_participant = await self.check_participant(self.request_id, self.user)
        if not is_participant:
            print(f"WebSocket connection rejected: User {self.user.username} is not part of request {self.request_id}")
            await self.close(code=4003)
            return

        self.room_group_name = f"chat_{self.request_id}"

        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
            content = data.get("content")
            image_data = data.get("image")  # Base64 encoded image
            original_filename = data.get("filename", "image.jpg")
            message_type = data.get("message_type", "text")
            
            # Handle image messages
            if image_data and message_type == "image":
                # Save message with image
                message_obj = await self.save_image_message(
                    self.request_id, 
                    self.user, 
                    image_data, 
                    original_filename
                )
            else:
                # Save text message
                if not content:
                    return
                message_obj = await self.save_message(content, self.request_id, self.user, message_type)

            # Trigger notification to other participant asynchronously
            await self.trigger_message_notification(message_obj, self.user)

            # Build response payload
            response_data = {
                "id": message_obj.id,
<<<<<<< HEAD
                "content": message_obj.content,  # Use 'content' to match frontend expectation
                "message": message_obj.content,  # Keep 'message' for backwards compatibility
                "sender": message_obj.sender.id,  # Use 'sender' to match frontend
                "sender_id": message_obj.sender.id,  # Keep 'sender_id' for backwards compatibility
=======
                "message": message_obj.content,
                "sender_id": message_obj.sender.id,
>>>>>>> main
                "sender_name": str(message_obj.sender),
                "timestamp": message_obj.timestamp.isoformat(),
                "message_type": message_obj.message_type,
            }
            
            # Include images if present
            if hasattr(message_obj, 'images') and message_obj.images.exists():
                response_data["images"] = await self.get_message_images(message_obj)
            
            # Include final price fields if present
            if message_obj.message_type == "final_price":
                response_data["final_price_amount"] = float(message_obj.final_price_amount) if message_obj.final_price_amount else None
                response_data["quantity"] = float(message_obj.quantity) if message_obj.quantity else None
                response_data["final_price_status"] = message_obj.final_price_status
                response_data["payment_tracking_id"] = message_obj.payment_tracking_id
                response_data["payment_status"] = message_obj.payment_status

            # Broadcast to entire group
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    "type": "chat_message",
                    **response_data
                }
            )
        except Exception as e:
            print(f"Error receiving message: {e}")

    async def chat_message(self, event):
        # Send message to WebSocket
        await self.send(text_data=json.dumps(event))

    @database_sync_to_async
    def save_message(self, content, request_id, user, message_type="text"):
        contact_request = ContactRequest.objects.get(id=request_id)
        return Message.objects.create(
            contact_request=contact_request,
            sender=user,
            content=content,
            message_type=message_type
        )
    
    @database_sync_to_async
    def save_image_message(self, request_id, user, image_data, original_filename):
        """Save a message with an attached image from base64 data"""
        contact_request = ContactRequest.objects.get(id=request_id)
        
        # Create the message
        message = Message.objects.create(
            contact_request=contact_request,
            sender=user,
            content="",  # Empty for image-only messages
            message_type="image"
        )
        
        # Decode base64 image
        if ',' in image_data:
            format, imgstr = image_data.split(',', 1)
        else:
            imgstr = image_data
        
        image_bytes = base64.b64decode(imgstr)
        
        # Save the image
        ChatImage.objects.create(
            message=message,
            image=ContentFile(image_bytes, name=original_filename),
            file_size=len(image_bytes),
            original_filename=original_filename
        )
        
        return message
    
    @database_sync_to_async
    def get_message_images(self, message_obj):
        """Get serialized images for a message"""
        images = []
        for img in message_obj.images.all():
            images.append({
                "id": img.id,
                "image_url": img.image.url if img.image else None,
                "uploaded_at": img.uploaded_at.isoformat(),
                "file_size": img.file_size,
                "original_filename": img.original_filename
            })
        return images
        
    @database_sync_to_async
    def check_participant(self, request_id, user):
        try:
            req = ContactRequest.objects.get(id=request_id)
            return user == req.buyer or user == req.farmer or user.is_staff
        except ContactRequest.DoesNotExist:
            return False

    @database_sync_to_async
    def trigger_message_notification(self, message_obj, sender):
        try:
            from notifications.utils import notify
            req = message_obj.contact_request
            other_user = req.farmer if sender == req.buyer else req.buyer
            notify(
                user=other_user,
                notif_type='message',
                title="New Message",
                message=f"New message from {sender.username}: {message_obj.content[:50] if message_obj.content else '[Image]'}"
            )
        except Exception as e:
            print(f"Error sending message notification: {e}")
    
class SupportChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # Parse query string safely
        query_string = self.scope.get('query_string', b'').decode()
        query_params = {}
        for param in query_string.split('&'):
            if '=' in param:
                key, value = param.split('=', 1)
                query_params[key] = value
        
        self.admin_id = query_params.get('admin_id')
        self.user_id = query_params.get('user_id')
        
        if not self.admin_id or not self.user_id:
            await self.close(code=4000)  # Custom close code for bad request
            return

        # Prevent integer parsing crashes from invalid inputs
        if not self.admin_id.isdigit() or not self.user_id.isdigit():
            await self.close(code=4000)
            return
        
        # Check authentication (JWT middleware should have set scope['user'])
        user = self.scope.get("user")
        if not user or not user.is_authenticated:
            print(f"WebSocket auth failed for user: {user}")
            await self.close(code=4001)  # Custom close code for auth failed
            return

        # Security check: verify connected user is actually a participant of this support room
        if str(user.id) not in [str(self.admin_id), str(self.user_id)]:
            print(f"WebSocket connection rejected: User {user.id} not allowed to join support channel between {self.admin_id} and {self.user_id}")
            await self.close(code=4003)
            return

        # Security check: verify that a user claiming admin credentials has the admin role
        if str(user.id) == str(self.admin_id) and user.role != 'admin':
            print(f"WebSocket connection rejected: User {user.id} claiming to be admin is not an admin")
            await self.close(code=4003)
            return

        admin_int = int(self.admin_id)
        user_int = int(self.user_id)
        self.room_group_name = f"support_{min(admin_int, user_int)}_{max(admin_int, user_int)}"

        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()
        print(f"✅ Support WebSocket connected: admin={self.admin_id}, user={self.user_id}")

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
            if data.get("type") == "support_message":
                content = data.get("content")
                recipient_id = data.get("recipient_id")
                
                if not content or not recipient_id:
                    return
                
                # Save message to DB via async wrapper
                message = await self.save_support_message(
                    content, 
                    recipient_id,
                    self.scope["user"]
                )
                
                # Broadcast to the support room group
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        "type": "support_message",
                        "message": {
                            "id": message.id,
                            "content": message.content,
                            "sender": message.sender.id,
                            "sender_role": message.sender_role,
                            "recipient": message.recipient.id,
                            "timestamp": message.timestamp.isoformat(),
                            "is_read": False
                        }
                    }
                )
        except Exception as e:
            print(f"Error in SupportChatConsumer.receive: {e}")

    async def support_message(self, event):
        await self.send(text_data=json.dumps({
            "type": "support_message",
            "message": event["message"]
        }))

    @database_sync_to_async
    def save_support_message(self, content, recipient_id, sender):
        from .models import SupportMessage
        from users.models import User
        from notifications.utils import notify
        
        try:
            recipient = User.objects.get(id=recipient_id)
            msg = SupportMessage.objects.create(
                sender=sender,
                recipient=recipient,
                content=content,
                sender_role='admin' if sender.role == 'admin' else 'user'
            )
            # Create a notification for the recipient
            notify(
                user=recipient,
                notif_type='message',
                title="New Support Message",
                message=f"Support message from {sender.username}: {content[:50]}"
            )
            return msg
        except User.DoesNotExist:
            print(f"User {recipient_id} not found in save_support_message")
            raise