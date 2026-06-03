from django.contrib import admin
from .models import ContactRequest, Message

@admin.register(ContactRequest)
class ContactRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'buyer', 'farmer', 'listing', 'status', 'requested_at')
    list_filter = ('status', 'requested_at')
    search_fields = ('buyer__username', 'farmer__username')

@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ('id', 'sender', 'contact_request', 'timestamp', 'is_read')
    list_filter = ('is_read', 'timestamp')
    readonly_fields = ('timestamp',)