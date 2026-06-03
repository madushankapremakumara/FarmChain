from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIRequestFactory, force_authenticate
from rest_framework.exceptions import PermissionDenied, ValidationError
from core.exceptions import custom_exception_handler
from listings.views import ListingListCreateView
from chat.views import ChatMessagesView
from chat.models import ContactRequest
from listings.models import Listing
from sales.models import Sale
from sales.views import UserStatsView, AdminStatsView
from django.db.models import Sum, F

User = get_user_model()

class CustomExceptionHandlerTests(TestCase):
    def test_handler_with_dictionary(self):
        exc = ValidationError({"detail": "This is a dictionary validation error."})
        res = custom_exception_handler(exc, {})
        self.assertIsNotNone(res)
        self.assertEqual(res.data["error"], "This is a dictionary validation error.")
        self.assertIn("errors", res.data)

    def test_handler_with_list(self):
        exc = ValidationError(["This is a list error."])
        res = custom_exception_handler(exc, {})
        self.assertIsNotNone(res)
        self.assertEqual(res.data["error"], "Validation failed")
        self.assertEqual(res.data["errors"], ["This is a list error."])

class ListingsViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")

    def test_non_farmer_create_listing_validation_error(self):
        view = ListingListCreateView.as_view()
        request = self.factory.post('/api/listings/', {"crop_name": "Carrot", "quantity_kg": 100, "district": "Colombo"})
        force_authenticate(request, user=self.buyer)
        response = view(request)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

class ChatSecurityTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.other_user = User.objects.create_user(username="other1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        
        self.listing = Listing.objects.create(
            farmer=self.farmer, crop_name="Carrot", quantity_kg=100, price_per_kg=120, district="Colombo", status="active"
        )
        self.req = ContactRequest.objects.create(
            buyer=self.buyer, farmer=self.farmer, listing=self.listing, status="approved"
        )

    def test_unauthorized_user_cannot_view_messages(self):
        view = ChatMessagesView.as_view()
        request = self.factory.get(f'/api/chat/requests/{self.req.id}/messages/')
        force_authenticate(request, user=self.other_user)
        response = view(request, request_id=self.req.id)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

class SalesStatsTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.listing = Listing.objects.create(
            farmer=self.farmer, crop_name="Carrot", quantity_kg=100, price_per_kg=120, district="Colombo", status="active"
        )
        self.sale = Sale.objects.create(
            listing=self.listing, buyer=self.buyer, farmer=self.farmer, final_price=150, quantity_sold=50, payment_status="completed"
        )

    def test_stats_revenue_and_spending(self):
        view = UserStatsView.as_view()
        
        # Test farmer stats
        request = self.factory.get('/api/sales/user-stats/')
        force_authenticate(request, user=self.farmer)
        response = view(request)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['total_revenue'], 7500.0)
        self.assertEqual(response.data['total_quantity'], 50.0)

        # Test buyer stats
        request = self.factory.get('/api/sales/user-stats/')
        force_authenticate(request, user=self.buyer)
        response = view(request)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['total_spent'], 7500.0)
