from django.db import models
from django.conf import settings


class Sale(models.Model):
    listing = models.ForeignKey('listings.Listing', on_delete=models.PROTECT, related_name='sales')
    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='purchases'  # buyer.purchases.all()
    )
    farmer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='sales_history'  # farmer.sales_history.all()
    )
    final_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity_sold = models.DecimalField(max_digits=8, decimal_places=2)
    sold_at = models.DateTimeField(auto_now_add=True)

    # ✅ NEW: Payment tracking
    payment_status = models.CharField(
        max_length=20,
        choices=[
            ('pending', 'Pending'),
            ('completed', 'Completed'),
            ('refunded', 'Refunded')
        ],
        default='completed'
    )

    class Meta:
        ordering = ['-sold_at']
        verbose_name_plural = 'Sales'
        # ✅ Prevent duplicate sales for same listing
        constraints = [
            models.UniqueConstraint(fields=['listing'], name='unique_sale_per_listing')
        ]

    def __str__(self):
        buyer_name = self.buyer.username if self.buyer else 'Unknown'
        farmer_name = self.farmer.username if self.farmer else 'Unknown'
        return f"Sale: {self.listing.crop_name} | {buyer_name} → {farmer_name}"

    # ✅ Computed property for total value
    @property
    def total_value(self):
        return self.final_price * self.quantity_sold