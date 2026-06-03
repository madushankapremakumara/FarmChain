from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIRequestFactory, force_authenticate
from rest_framework.exceptions import PermissionDenied
from pricing.models import MarketPrice
from pricing.views import MarketPriceListView, AdminPriceUpdateView, MarketPriceDetailView
from pricing.serializers import MarketPriceSerializer

User = get_user_model()

class MarketPriceModelTests(TestCase):
    def test_market_price_creation(self):
        """Test creating a MarketPrice instance"""
        price = MarketPrice.objects.create(
            crop_name="Carrot",
            market_location="Dambulla",
            price_per_kg=150.00
        )
        self.assertEqual(str(price), "Carrot @ Dambulla - Rs. 150.00")
        self.assertEqual(price.crop_name, "Carrot")
        self.assertEqual(price.price_per_kg, 150.00)

    def test_unique_together_constraint(self):
        """Test that duplicate crop+location combinations are prevented"""
        MarketPrice.objects.create(
            crop_name="Carrot",
            market_location="Dambulla",
            price_per_kg=150.00
        )
        # Should raise IntegrityError on duplicate
        from django.db import IntegrityError
        with self.assertRaises(IntegrityError):
            MarketPrice.objects.create(
                crop_name="Carrot",
                market_location="Dambulla",
                price_per_kg=200.00
            )

class MarketPriceListViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="testuser", password="password")
        
    def test_list_all_prices(self):
        """Test listing all market prices"""
        MarketPrice.objects.create(crop_name="Carrot", market_location="Dambulla", price_per_kg=150.00)
        MarketPrice.objects.create(crop_name="Onion", market_location="Colombo", price_per_kg=200.00)
        
        view = MarketPriceListView.as_view()
        request = self.factory.get('/api/prices/')
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 2)

    def tearDown(self):
        MarketPrice.objects.all().delete()

    def test_filter_by_crop(self):
        """Test filtering prices by crop name"""
        MarketPrice.objects.create(crop_name="Carrot", market_location="Dambulla", price_per_kg=150.00)
        MarketPrice.objects.create(crop_name="Onion", market_location="Colombo", price_per_kg=200.00)
        
        view = MarketPriceListView.as_view()
        request = self.factory.get('/api/prices/', {'crop': 'Carrot'})
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(response.data['results'][0]['crop_name'], "Carrot")

    def test_filter_by_location(self):
        """Test filtering prices by location"""
        MarketPrice.objects.create(crop_name="Carrot", market_location="Dambulla", price_per_kg=150.00)
        MarketPrice.objects.create(crop_name="Onion", market_location="Colombo", price_per_kg=200.00)
        
        view = MarketPriceListView.as_view()
        request = self.factory.get('/api/prices/', {'location': 'Colombo'})
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(response.data['results'][0]['market_location'], "Colombo")

class AdminPriceUpdateViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.admin = User.objects.create_user(username="admin", password="password", role="admin", is_staff=True)
        self.regular_user = User.objects.create_user(username="user", password="password", role="buyer")
        
    def test_admin_can_update_price(self):
        """Test that admin users can update market prices"""
        view = AdminPriceUpdateView.as_view()
        data = {
            'crop_name': 'Carrot',
            'market_location': 'Dambulla',
            'price_per_kg': 180.00
        }
        request = self.factory.post('/api/prices/admin/update/', data)
        force_authenticate(request, user=self.admin)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(MarketPrice.objects.count(), 1)
        price = MarketPrice.objects.first()
        self.assertEqual(price.price_per_kg, 180.00)
        self.assertEqual(price.updated_by, self.admin)

    def test_non_admin_cannot_update_price(self):
        """Test that non-admin users cannot update market prices"""
        view = AdminPriceUpdateView.as_view()
        data = {
            'crop_name': 'Carrot',
            'market_location': 'Dambulla',
            'price_per_kg': 180.00
        }
        request = self.factory.post('/api/prices/admin/update/', data)
        force_authenticate(request, user=self.regular_user)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_update_existing_price(self):
        """Test updating an existing price entry"""
        MarketPrice.objects.create(
            crop_name="Carrot",
            market_location="Dambulla",
            price_per_kg=150.00
        )
        
        view = AdminPriceUpdateView.as_view()
        data = {
            'crop_name': 'Carrot',
            'market_location': 'Dambulla',
            'price_per_kg': 200.00
        }
        request = self.factory.post('/api/prices/admin/update/', data)
        force_authenticate(request, user=self.admin)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(MarketPrice.objects.count(), 1)
        price = MarketPrice.objects.first()
        self.assertEqual(price.price_per_kg, 200.00)

class MarketPriceDetailViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.admin = User.objects.create_user(username="admin", password="password", role="admin", is_staff=True)
        self.price = MarketPrice.objects.create(
            crop_name="Carrot",
            market_location="Dambulla",
            price_per_kg=150.00
        )
        
    def test_retrieve_price(self):
        """Test retrieving a single price entry"""
        from pricing.views import MarketPriceDetailView
        view = MarketPriceDetailView.as_view()
        request = self.factory.get(f'/api/prices/{self.price.id}/')
        force_authenticate(request, user=self.admin)
        response = view(request, pk=self.price.id)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['crop_name'], "Carrot")

    def test_admin_can_update_price_detail(self):
        """Test that admin can update a price entry"""
        from pricing.views import MarketPriceDetailView
        view = MarketPriceDetailView.as_view()
        data = {'price_per_kg': 250.00}
        request = self.factory.patch(f'/api/prices/{self.price.id}/', data)
        force_authenticate(request, user=self.admin)
        response = view(request, pk=self.price.id)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.price.refresh_from_db()
        self.assertEqual(self.price.price_per_kg, 250.00)

    def test_admin_can_delete_price(self):
        """Test that admin can delete a price entry"""
        from pricing.views import MarketPriceDetailView
        view = MarketPriceDetailView.as_view()
        request = self.factory.delete(f'/api/prices/{self.price.id}/')
        force_authenticate(request, user=self.admin)
        response = view(request, pk=self.price.id)
        
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(MarketPrice.objects.count(), 0)
