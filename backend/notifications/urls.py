from django.urls import path
from .views import NotificationListView, MarkAsReadView, MarkAllAsReadView

urlpatterns = [
    path('', NotificationListView.as_view(), name='notif-list'),
    path('read/', MarkAsReadView.as_view(), name='notif-read'),
    path('read-all/', MarkAllAsReadView.as_view(), name='notif-read-all'),
]