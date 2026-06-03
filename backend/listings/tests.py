from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIRequestFactory, force_authenticate
from listings.models import Listing
from listings.views import ListingListCreateView, ListingDetailView, IsFarmerOrReadOnly

User = get_user_model()

class ListingModelTests(TestCase):
    def test_listing_creation(self):
        """Test creating a Listing instance"""
        farmer = User.objects.create_user(
            username="farmer1", 
            password="password", 
            role="farmer",
            province="Western",
            district="Colombo",
            location="Village"
        )
        listing = Listing.objects.create(
            farmer=farmer,
            crop_name="Carrot",
            district="Colombo",
            quantity_kg=100,
            price_per_kg=120
        )
        self.assertEqual(str(listing), "Carrot (100.00kg) - farmer1")
        self.assertEqual(listing.status, 'active')

    def test_listing_age_display(self):
        """Test the age_display property"""
        farmer = User.objects.create_user(
            username="farmer1", 
            password="password", 
            role="farmer",
            province="Western",
            district="Colombo",
            location="Village"
        )
        listing = Listing.objects.create(
            farmer=farmer,
            crop_name="Carrot",
            district="Colombo",
            quantity_kg=100
        )
        self.assertIn("ago", listing.age_display)

class IsFarmerOrReadOnlyPermissionTests(TestCase):
    def setUp(self):
        self.permission = IsFarmerOrReadOnly()
        self.farmer = User.objects.create_user(
            username="farmer1", 
            password="password", 
            role="farmer",
            province="Western",
            district="Colombo",
            location="Village"
        )
        self.buyer = User.objects.create_user(
            username="buyer1", 
            password="password", 
            role="buyer",
            province="Western",
            district="Colombo",
            location="Village"
        )

    def test_safe_methods_allowed_for_all(self):
        """Test that GET, HEAD, OPTIONS are allowed for all users"""
        request = type('MockRequest', (), {'method': 'GET'})()
        self.assertTrue(self.permission.has_permission(request, None))
        
        request.method = 'HEAD'
        self.assertTrue(self.permission.has_permission(request, None))
        
        request.method = 'OPTIONS'
        self.assertTrue(self.permission.has_permission(request, None))

    def test_create_requires_farmer(self):
        """Test that POST requires farmer role"""
        request = type('MockRequest', (), {'method': 'POST', 'user': self.farmer})()
        self.assertTrue(self.permission.has_permission(request, None))
        
        request.user = self.buyer
        self.assertFalse(self.permission.has_permission(request, None))

    def test_object_permission_for_owner(self):
        """Test that owners can edit their listings"""
        farmer = User.objects.create_user(
            username="farmer2", 
            password="password", 
            role="farmer",
            province="Western",
            district="Colombo",
            location="Village"
        )
        listing = Listing.objects.create(
            farmer=farmer,
            crop_name="Carrot",
            district="Colombo",
            quantity_kg=100
        )
        request = type('MockRequest', (), {'method': 'PUT', 'user': farmer})()
        self.assertTrue(self.permission.has_object_permission(request, None, listing))

class ListingListCreateViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.farmer = User.objects.create_user(
            username="farmer1", 
            password="password", 
            role="farmer",
            province="Western",
            district="Colombo",
            location="Village"
        )
        self.buyer = User.objects.create_user(
            username="buyer1", 
            password="password", 
            role="buyer",
            province="Western",
            district="Colombo",
            location="Village"
        )
        self.admin = User.objects.create_user(
            username="admin1", 
            password="password", 
            role="admin",
            province="Western",
            district="Colombo",
            location="Village",
            is_staff=True
        )

    def test_list_active_listings(self):
        """Test listing only active listings for regular users"""
        Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100, status='active')
        Listing.objects.create(farmer=self.farmer, crop_name="Onion", district="Colombo", quantity_kg=50, status='sold')
        
        view = ListingListCreateView.as_view()
        request = self.factory.get('/api/listings/')
        force_authenticate(request, user=self.buyer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['crop_name'], "Carrot")

    def test_admin_sees_all_listings(self):
        """Test that admins see all listings regardless of status"""
        Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100, status='active')
        Listing.objects.create(farmer=self.farmer, crop_name="Onion", district="Colombo", quantity_kg=50, status='sold')
        
        view = ListingListCreateView.as_view()
        request = self.factory.get('/api/listings/')
        force_authenticate(request, user=self.admin)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_farmer_can_create_listing(self):
        """Test that farmers can create listings"""
        view = ListingListCreateView.as_view()
        data = {'crop_name': 'Potato', 'district': 'Kandy', 'quantity_kg': 200, 'price_per_kg': 100}
        request = self.factory.post('/api/listings/', data)
        force_authenticate(request, user=self.farmer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Listing.objects.count(), 1)
        self.assertEqual(Listing.objects.first().crop_name, "Potato")

    def test_buyer_cannot_create_listing(self):
        """Test that buyers cannot create listings"""
        view = ListingListCreateView.as_view()
        data = {'crop_name': 'Potato', 'district': 'Kandy', 'quantity_kg': 200}
        request = self.factory.post('/api/listings/', data)
        force_authenticate(request, user=self.buyer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_filter_by_crop_name(self):
        """Test filtering listings by crop name"""
        Listing.objects.create(farmer=self.farmer, crop_name="Carrot", district="Colombo", quantity_kg=100)
        Listing.objects.create(farmer=self.farmer, crop_name="Onion", district="Colombo", quantity_kg=50)
        
        view = ListingListCreateView.as_view()
        request = self.factory.get('/api/listings/', {'crop_name': 'Carrot'})
        force_authenticate(request, user=self.buyer)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

class ListingDetailViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.farmer = User.objects.create_user(
            username="farmer1", 
            password="password", 
            role="farmer",
            province="Western",
            district="Colombo",
            location="Village"
        )
        self.other_user = User.objects.create_user(
            username="other1", 
            password="password", 
            role="buyer",
            province="Western",
            district="Colombo",
            location="Village"
        )
        self.listing = Listing.objects.create(
            farmer=self.farmer,
            crop_name="Carrot",
            district="Colombo",
            quantity_kg=100
        )

    def test_retrieve_listing(self):
        """Test retrieving a single listing"""
        view = ListingDetailView.as_view()
        request = self.factory.get(f'/api/listings/{self.listing.id}/')
        force_authenticate(request, user=self.other_user)
        response = view(request, pk=self.listing.id)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['crop_name'], "Carrot")

    def test_owner_can_update_listing(self):
        """Test that the owner can update their listing"""
        view = ListingDetailView.as_view()
        data = {'quantity_kg': 150}
        request = self.factory.patch(f'/api/listings/{self.listing.id}/', data)
        force_authenticate(request, user=self.farmer)
        response = view(request, pk=self.listing.id)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.listing.refresh_from_db()
        self.assertEqual(self.listing.quantity_kg, 150)

    def test_mark_listing_as_sold(self):
        """Test marking a listing as sold"""
        view = ListingDetailView.as_view()
        data = {'status': 'sold'}
        request = self.factory.patch(f'/api/listings/{self.listing.id}/', data)
        force_authenticate(request, user=self.farmer)
        response = view(request, pk=self.listing.id)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.listing.refresh_from_db()
        self.assertEqual(self.listing.status, 'sold')

    def test_non_owner_cannot_update_listing(self):
        """Test that non-owners cannot update listings"""
        view = ListingDetailView.as_view()
        data = {'quantity_kg': 150}
        request = self.factory.patch(f'/api/listings/{self.listing.id}/', data)
        force_authenticate(request, user=self.other_user)
        response = view(request, pk=self.listing.id)
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
