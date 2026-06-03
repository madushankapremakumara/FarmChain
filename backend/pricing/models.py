from django.db import models
from django.conf import settings

class MarketPrice(models.Model):
    crop_name = models.CharField(max_length=100)
    market_location = models.CharField(max_length=100, help_text="e.g., Dambulla, Thambuttegama")
    price_per_kg = models.DecimalField(max_digits=10, decimal_places=2)
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='price_updates')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('crop_name', 'market_location')
        ordering = ['-updated_at']
        indexes = [models.Index(fields=['crop_name', 'market_location'])]

    def __str__(self):
        return f"{self.crop_name} @ {self.market_location} - Rs. {self.price_per_kg:.2f}"