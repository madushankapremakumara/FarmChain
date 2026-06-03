from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ('username', 'email', 'role', 'is_staff', 'province', 'district', 'location', 'phone', 'is_verified', 'is_blocked', 'preferred_language')
    list_filter = ('role', 'is_staff', 'is_verified', 'is_blocked', 'preferred_language', 'province', 'district')
    search_fields = ('username', 'email', 'phone', 'location', 'province', 'district')
    ordering = ('-date_joined',)
    
    fieldsets = (
        (None, {'fields': ('username', 'password')}),
        ('Personal Info', {'fields': ('email', 'first_name', 'last_name')}),
        ('Profile', {'fields': ('role', 'phone', 'province', 'district', 'location', 'preferred_language', 'is_verified', 'is_blocked', 'saved_farmers')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
    )
    add_fieldsets = (
        (None, {'fields': ('username', 'password1', 'password2', 'role')}),
        ('Location (Required)', {'fields': ('province', 'district', 'location')}),
    )