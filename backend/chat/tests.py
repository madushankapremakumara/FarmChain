from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIRequestFactory, force_authenticate
from chat.models import ContactRequest, Message, ChatImage, SupportMessage
from chat.views import RequestContactView, MyContactRequestsView, RespondToRequestView, ChatMessagesView
from listings.models import Listing

User = get_user_model()

class ContactRequestModelTests(TestCase):
    def test_contact_request_creation(self):
        """Test creating a ContactRequest instance"""
        buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        listing = Listing.objects.create(farmer=farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)
        
        req = ContactRequest.objects.create(buyer=buyer, farmer=farmer, listing=listing)
        self.assertEqual(str(req), "buyer1 -> farmer1 (pending)")
        self.assertEqual(req.status, 'pending')

class MessageModelTests(TestCase):
    def test_message_creation(self):
        """Test creating a Message instance"""
        buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        listing = Listing.objects.create(farmer=farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)
        req = ContactRequest.objects.create(buyer=buyer, farmer=farmer, listing=listing, status='approved')
        
        msg = Message.objects.create(contact_request=req, sender=buyer, content="Hello!", message_type='text')
        self.assertIn("Hello!", str(msg))

class RequestContactViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.listing = Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)

    def test_buyer_can_request_contact(self):
        """Test that buyers can request contact with farmers"""
        view = RequestContactView.as_view()
        data = {'listing': self.listing.id, 'farmer': self.farmer.id}
        request = self.factory.post('/api/chat/request/', data)
        force_authenticate(request, user=self.buyer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(ContactRequest.objects.count(), 1)

    def test_non_buyer_cannot_request_contact(self):
        """Test that non-buyers cannot request contact"""
        farmer2 = User.objects.create_user(username="farmer2", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        view = RequestContactView.as_view()
        data = {'listing': self.listing.id, 'farmer': self.farmer.id}
        request = self.factory.post('/api/chat/request/', data)
        force_authenticate(request, user=farmer2)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

class MyContactRequestsViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.listing = Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)

    def test_get_my_contact_requests(self):
        """Test getting contact requests for current user"""
        ContactRequest.objects.create(buyer=self.buyer, farmer=self.farmer, listing=self.listing)
        
        view = MyContactRequestsView.as_view()
        request = self.factory.get('/api/chat/requests/')
        force_authenticate(request, user=self.buyer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

class RespondToRequestViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.listing = Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)
        self.req = ContactRequest.objects.create(buyer=self.buyer, farmer=self.farmer, listing=self.listing, status='pending')

    def test_farmer_can_approve_request(self):
        """Test that farmers can approve contact requests"""
        view = RespondToRequestView.as_view()
        data = {'action': 'approved'}
        request = self.factory.patch(f'/api/chat/requests/{self.req.id}/respond/', data)
        force_authenticate(request, user=self.farmer)
        response = view(request, request_id=self.req.id)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.req.refresh_from_db()
        self.assertEqual(self.req.status, 'approved')

    def test_farmer_can_decline_request(self):
        """Test that farmers can decline contact requests"""
        view = RespondToRequestView.as_view()
        data = {'action': 'declined'}
        request = self.factory.patch(f'/api/chat/requests/{self.req.id}/respond/', data)
        force_authenticate(request, user=self.farmer)
        response = view(request, request_id=self.req.id)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.req.refresh_from_db()
        self.assertEqual(self.req.status, 'declined')

    def test_invalid_action_returns_error(self):
        """Test that invalid action returns error"""
        view = RespondToRequestView.as_view()
        data = {'action': 'invalid'}
        request = self.factory.patch(f'/api/chat/requests/{self.req.id}/respond/', data)
        force_authenticate(request, user=self.farmer)
        response = view(request, request_id=self.req.id)
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

class ChatMessagesViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.other = User.objects.create_user(username="other1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.listing = Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)
        self.req = ContactRequest.objects.create(buyer=self.buyer, farmer=self.farmer, listing=self.listing, status='approved')

    def test_list_messages_in_chat(self):
        """Test listing messages in an approved chat"""
        Message.objects.create(contact_request=self.req, sender=self.buyer, content="Hello!")
        
        view = ChatMessagesView.as_view()
        request = self.factory.get(f'/api/chat/requests/{self.req.id}/messages/')
        force_authenticate(request, user=self.buyer)
        response = view(request, request_id=self.req.id)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_unauthorized_user_cannot_view_messages(self):
        """Test that unauthorized users cannot view messages"""
        view = ChatMessagesView.as_view()
        request = self.factory.get(f'/api/chat/requests/{self.req.id}/messages/')
        force_authenticate(request, user=self.other)
        response = view(request, request_id=self.req.id)
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_create_message_in_chat(self):
        """Test creating a message in an approved chat"""
        view = ChatMessagesView.as_view()
        data = {'content': 'Hi there!', 'message_type': 'text'}
        request = self.factory.post(f'/api/chat/requests/{self.req.id}/messages/', data)
        force_authenticate(request, user=self.buyer)
        response = view(request, request_id=self.req.id)
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Message.objects.count(), 1)
