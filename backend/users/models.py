# users/models.py
from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator

class User(AbstractUser):
    ROLE_CHOICES = [('farmer', 'Farmer'), ('buyer', 'Buyer'), ('admin', 'Admin')]
    LANG_CHOICES = [('en', 'English'), ('si', 'Sinhala'), ('ta', 'Tamil')]

    phone_regex = RegexValidator(regex=r'^\+?94\d{9}$', message="Use format: +94XXXXXXXXX")
    role = models.CharField(max_length=10, choices=ROLE_CHOICES)
    phone = models.CharField(max_length=15, validators=[phone_regex], unique=True, null=True, blank=True)
    province = models.CharField(max_length=100, help_text="Province")
    district = models.CharField(max_length=100, help_text="District")
    location = models.CharField(max_length=100, help_text="Village/City")
    preferred_language = models.CharField(max_length=5, choices=LANG_CHOICES, default='en')
    is_verified = models.BooleanField(default=False)
    is_blocked = models.BooleanField(default=False)
    saved_farmers = models.ManyToManyField('self', symmetrical=False, blank=True, related_name='saved_by')
    wallet_balance = models.DecimalField(max_digits=10, decimal_places=2, default=0.00, help_text="Farmer's wallet balance in LKR")

    class Meta:
        ordering = ['-date_joined']

    def __str__(self):
        return f"{self.username} ({self.role})"
    
    @property
    def is_admin(self):
        return self.is_staff or self.role == 'admin'