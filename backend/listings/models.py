from django.db import models
from django.conf import settings
from django.core.validators import FileExtensionValidator
from django.utils.timesince import timesince

def validate_image_size(value):
    if value.size > 200 * 1024:
        raise models.ValidationError("Image must be under 200KB")

class Listing(models.Model):
    STATUS_CHOICES = [('active', 'Active'), ('sold', 'Sold'), ('removed', 'Removed')]

    farmer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='listings')
    crop_name = models.CharField(max_length=100)
    district = models.CharField(max_length=100, help_text="For filtering (SRS FR 11)")
    location_detail = models.CharField(max_length=100, blank=True, help_text="Village/City")
    quantity_kg = models.DecimalField(max_digits=8, decimal_places=2)
    price_per_kg = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    
    # FIX: Made image optional
    image = models.ImageField(
        upload_to='listings/',
        validators=[FileExtensionValidator(['jpg', 'jpeg', 'png']), validate_image_size],
        null=True,
        blank=True
    )
    
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='active')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['crop_name', 'status']),
            models.Index(fields=['district', 'status']),
        ]

    def __str__(self):
        return f"{self.crop_name} ({self.quantity_kg:.2f}kg) - {self.farmer.username}"

    @property
    def age_display(self):
        return timesince(self.created_at) + " ago"