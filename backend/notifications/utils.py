from .models import Notification

def notify(user, notif_type, title, message):
    """Synchronous v1 helper. Call from chat, pricing, sales, etc."""
    Notification.objects.create(user=user, type=notif_type, title=title, message=message)