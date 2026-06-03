from django.db import models
from django.conf import settings

class ContactRequest(models.Model):
    STATUS_CHOICES = [('pending', 'Pending'), ('approved', 'Approved'), ('declined', 'Declined')]
    
    buyer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_requests')
    farmer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='received_requests')
    listing = models.ForeignKey('listings.Listing', on_delete=models.CASCADE)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    requested_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ('buyer', 'farmer', 'listing')
        ordering = ['-requested_at']

    def __str__(self):
        return f"{self.buyer.username} -> {self.farmer.username} ({self.status})"

class ChatImage(models.Model):
    """Stores images sent in chat"""
    message = models.ForeignKey('Message', on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='chat_images/', blank=True, null=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    file_size = models.IntegerField(help_text="File size in bytes")
    original_filename = models.CharField(max_length=255, blank=True)
    
    class Meta:
        ordering = ['uploaded_at']
    
    def __str__(self):
        return f"Image for message {self.message.id}"
    
    def delete(self, *args, **kwargs):
        # Delete the file from filesystem when model is deleted
        if self.image:
            self.image.delete(save=False)
        super().delete(*args, **kwargs)

class Message(models.Model):
    MESSAGE_TYPE_CHOICES = [
        ('text', 'Text'),
        ('image', 'Image'),
        ('final_price', 'Final Price Offer'),
    ]
    
    contact_request = models.ForeignKey(ContactRequest, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    content = models.TextField(max_length=2000, blank=True, help_text="Text content or final price description")
    message_type = models.CharField(max_length=20, choices=MESSAGE_TYPE_CHOICES, default='text')
    timestamp = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)
    
    # Fields for final price offers
    final_price_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    quantity = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    final_price_status = models.CharField(
        max_length=20,
        choices=[('pending', 'Pending'), ('accepted', 'Accepted'), ('declined', 'Declined')],
        null=True, blank=True
    )
    payment_tracking_id = models.CharField(max_length=100, null=True, blank=True, help_text="Mock payment tracking ID")
    payment_status = models.CharField(
        max_length=20,
        choices=[('pending', 'Pending'), ('processing', 'Processing'), ('completed', 'Completed'), ('failed', 'Failed')],
        null=True, blank=True
    )

    class Meta:
        ordering = ['timestamp']
        indexes = [
            models.Index(fields=['contact_request', 'timestamp']),
        ]

    def __str__(self):
        return f"{self.sender.username}: {self.content[:30]}... ({self.message_type})"
    
    def delete(self, *args, **kwargs):
        # Delete associated images when message is deleted
        for img in self.images.all():
            img.delete()
        super().delete(*args, **kwargs)
    
class SupportMessage(models.Model):
    """Messages between admin support and users"""
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='sent_support_messages'
    )
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='received_support_messages'
    )
    content = models.TextField(max_length=2000)
    timestamp = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)
    sender_role = models.CharField(
        max_length=10, 
        choices=[('admin', 'Admin'), ('user', 'User')]
    )

    class Meta:
        ordering = ['timestamp']
        indexes = [
            models.Index(fields=['sender', 'recipient']),
            models.Index(fields=['-timestamp']),
        ]

    def __str__(self):
        return f"{self.sender_role} {self.sender.username} → {self.recipient.username}"