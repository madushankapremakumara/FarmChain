from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIRequestFactory, force_authenticate
from notifications.models import Notification
from notifications.views import NotificationListView, MarkAsReadView, MarkAllAsReadView

User = get_user_model()

class NotificationModelTests(TestCase):
    def test_notification_creation(self):
        """Test creating a Notification instance"""
        user = User.objects.create_user(username="testuser", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        
        notif = Notification.objects.create(
            user=user,
            type='message',
            title='New Message',
            message='You have a new message!'
        )
        self.assertEqual(str(notif), "[message] testuser - New Message")
        self.assertFalse(notif.is_read)

class NotificationListViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="testuser", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.other_user = User.objects.create_user(username="other", password="password", role="buyer", province="Western", district="Colombo", location="Village")

    def test_get_notifications(self):
        """Test getting user's notifications"""
        Notification.objects.create(user=self.user, type='message', title='Message 1', message='Test')
        Notification.objects.create(user=self.user, type='sale', title='Sale 1', message='Test')
        
        view = NotificationListView.as_view()
        request = self.factory.get('/api/notifications/')
        force_authenticate(request, user=self.user)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['notifications']), 2)
        self.assertEqual(response.data['unread_count'], 2)

    def test_only_sees_own_notifications(self):
        """Test that users only see their own notifications"""
        Notification.objects.create(user=self.user, type='message', title='My Notif', message='Test')
        Notification.objects.create(user=self.other_user, type='sale', title='Other Notif', message='Test')
        
        view = NotificationListView.as_view()
        request = self.factory.get('/api/notifications/')
        force_authenticate(request, user=self.user)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['notifications']), 1)
        self.assertEqual(response.data['notifications'][0]['title'], 'My Notif')

class MarkAsReadViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="testuser", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.notif = Notification.objects.create(user=self.user, type='message', title='Test', message='Test')

    def test_mark_single_as_read(self):
        """Test marking a single notification as read"""
        view = MarkAsReadView.as_view()
        data = {'notification_id': self.notif.id}
        request = self.factory.post('/api/notifications/mark-read/', data)
        force_authenticate(request, user=self.user)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.notif.refresh_from_db()
        self.assertTrue(self.notif.is_read)

    def test_cannot_mark_others_notification(self):
        """Test that users cannot mark others' notifications as read"""
        other_user = User.objects.create_user(username="other", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        other_notif = Notification.objects.create(user=other_user, type='message', title='Other', message='Test')
        
        view = MarkAsReadView.as_view()
        data = {'notification_id': other_notif.id}
        request = self.factory.post('/api/notifications/mark-read/', data)
        force_authenticate(request, user=self.user)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

class MarkAllAsReadViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="testuser", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        Notification.objects.create(user=self.user, type='message', title='Notif 1', message='Test')
        Notification.objects.create(user=self.user, type='sale', title='Notif 2', message='Test')
        Notification.objects.create(user=self.user, type='price', title='Notif 3', message='Test')

    def test_mark_all_as_read(self):
        """Test marking all notifications as read"""
        view = MarkAllAsReadView.as_view()
        request = self.factory.post('/api/notifications/mark-all-read/')
        force_authenticate(request, user=self.user)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['count'], 3)
        self.assertEqual(Notification.objects.filter(user=self.user, is_read=False).count(), 0)
