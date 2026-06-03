from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIRequestFactory, force_authenticate
from sales.models import Sale
from sales.views import MySalesView, MyPurchasesView, UserStatsView, AdminStatsView
from listings.models import Listing

User = get_user_model()

class SaleModelTests(TestCase):
    def test_sale_creation(self):
        """Test creating a Sale instance"""
        farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        listing = Listing.objects.create(farmer=farmer, crop_name="Carrot", district="Colombo", quantity_kg=100, price_per_kg=120)
        
        sale = Sale.objects.create(
            listing=listing,
            buyer=buyer,
            farmer=farmer,
            final_price=150,
            quantity_sold=50,
            payment_status='completed'
        )
        self.assertIn("Sale:", str(sale))
        self.assertEqual(sale.total_value, 7500.0)

    def test_unique_sale_per_listing(self):
        """Test that each listing can only have one sale"""
        farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        listing = Listing.objects.create(farmer=farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)
        
        Sale.objects.create(listing=listing, buyer=buyer, farmer=farmer, final_price=150, quantity_sold=50)
        
        from django.db import IntegrityError
        with self.assertRaises(IntegrityError):
            Sale.objects.create(listing=listing, buyer=buyer, farmer=farmer, final_price=100, quantity_sold=30)

class MySalesViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.listing = Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)

    def test_farmer_sees_their_sales(self):
        """Test that farmers see their own sales"""
        Sale.objects.create(listing=self.listing, buyer=self.buyer, farmer=self.farmer, final_price=150, quantity_sold=50)
        
        view = MySalesView.as_view()
        request = self.factory.get('/api/sales/my-sales/')
        force_authenticate(request, user=self.farmer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_buyer_does_not_see_sales_as_seller(self):
        """Test that buyers don't see sales where they are not the seller"""
        Sale.objects.create(listing=self.listing, buyer=self.buyer, farmer=self.farmer, final_price=150, quantity_sold=50)
        
        view = MySalesView.as_view()
        request = self.factory.get('/api/sales/my-sales/')
        force_authenticate(request, user=self.buyer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

class MyPurchasesViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.listing = Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)

    def test_buyer_sees_their_purchases(self):
        """Test that buyers see their own purchases"""
        Sale.objects.create(listing=self.listing, buyer=self.buyer, farmer=self.farmer, final_price=150, quantity_sold=50)
        
        view = MyPurchasesView.as_view()
        request = self.factory.get('/api/sales/my-purchases/')
        force_authenticate(request, user=self.buyer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

class UserStatsViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.listing = Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)

    def test_farmer_stats(self):
        """Test farmer statistics"""
        Sale.objects.create(listing=self.listing, buyer=self.buyer, farmer=self.farmer, final_price=150, quantity_sold=50)
        
        view = UserStatsView.as_view()
        request = self.factory.get('/api/sales/user-stats/')
        force_authenticate(request, user=self.farmer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['total_sales'], 1)
        self.assertEqual(response.data['total_revenue'], 7500.0)
        self.assertEqual(response.data['total_quantity'], 50.0)

    def test_buyer_stats(self):
        """Test buyer statistics"""
        Sale.objects.create(listing=self.listing, buyer=self.buyer, farmer=self.farmer, final_price=150, quantity_sold=50)
        
        view = UserStatsView.as_view()
        request = self.factory.get('/api/sales/user-stats/')
        force_authenticate(request, user=self.buyer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['total_purchases'], 1)
        self.assertEqual(response.data['total_spent'], 7500.0)

class AdminStatsViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.admin = User.objects.create_user(username="admin", password="password", role="admin", province="Western", district="Colombo", location="Village", is_staff=True)
        self.farmer = User.objects.create_user(username="farmer1", password="password", role="farmer", province="Western", district="Colombo", location="Village")
        self.buyer = User.objects.create_user(username="buyer1", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.listing = Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)

    def test_admin_stats(self):
        """Test admin statistics"""
        Sale.objects.create(listing=self.listing, buyer=self.buyer, farmer=self.farmer, final_price=150, quantity_sold=50, payment_status='completed')
        
        view = AdminStatsView.as_view()
        request = self.factory.get('/api/sales/admin-stats/')
        force_authenticate(request, user=self.admin)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['total_sales'], 1)
        self.assertEqual(response.data['total_revenue'], 7500.0)
        self.assertEqual(response.data['active_farmers'], 1)
        self.assertEqual(response.data['active_buyers'], 1)
        self.assertEqual(response.data['completed_deals'], 1)

    def test_non_admin_cannot_access_stats(self):
        """Test that non-admin users cannot access admin stats"""
        view = AdminStatsView.as_view()
        request = self.factory.get('/api/sales/admin-stats/')
        force_authenticate(request, user=self.buyer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
