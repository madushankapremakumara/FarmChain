from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Notification
from .serializers import NotificationSerializer

class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

    def list(self, request, *args, **kwargs):
        qs = self.get_queryset()
        serializer = self.get_serializer(qs, many=True)
        unread_count = qs.filter(is_read=False).count()
        return Response({"notifications": serializer.data, "unread_count": unread_count})

class MarkAsReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def post(self, request, *args, **kwargs):
        notif_id = request.data.get('notification_id')
        try:
            notif = Notification.objects.get(id=notif_id, user=request.user, is_read=False)
            notif.is_read = True
            notif.save()
            return Response({"status": "read"})
        except Notification.DoesNotExist:
            return Response({"error": "Not found or already read"}, status=404)

class MarkAllAsReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def post(self, request, *args, **kwargs):
        count = Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"status": "all_read", "count": count})