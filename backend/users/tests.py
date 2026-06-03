from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIRequestFactory, force_authenticate
from users.views import RegisterView, ProfileView, AdminUserListView, AdminUserActionView
from users.serializers import UserRegisterSerializer

User = get_user_model()

class UserModelTests(TestCase):
    def test_user_creation(self):
        """Test creating a User instance"""
        user = User.objects.create_user(
            username="testuser",
            password="password",
            role="farmer",
            province="Western",
            district="Colombo",
            location="Village"
        )
        self.assertEqual(str(user), "testuser (farmer)")
        self.assertFalse(user.is_verified)
        self.assertFalse(user.is_blocked)

    def test_is_admin_property(self):
        """Test the is_admin property"""
        # Regular admin
        admin = User.objects.create_user(username="admin", password="password", role="admin", province="Western", district="Colombo", location="Village")
        self.assertTrue(admin.is_admin)
        
        # Staff user
        staff = User.objects.create_user(username="staff", password="password", role="buyer", province="Western", district="Colombo", location="Village", is_staff=True)
        self.assertTrue(staff.is_admin)
        
        # Regular user
        user = User.objects.create_user(username="user", password="password", role="buyer", province="Western", district="Colombo", location="Village")
        self.assertFalse(user.is_admin)

    def test_phone_validation(self):
        """Test phone number validation"""
        from django.core.exceptions import ValidationError
        
        # Valid phone number
        user = User.objects.create_user(
            username="validuser",
            password="password",
            role="buyer",
            province="Western",
            district="Colombo",
            location="Village",
            phone="+94771234567"
        )
        self.assertEqual(user.phone, "+94771234567")

class RegisterViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()

    def test_register_new_user(self):
        """Test registering a new user"""
        view = RegisterView.as_view()
        data = {
            'username': 'newuser',
            'password': 'password123',
            'email': 'new@example.com',
            'first_name': 'John',
            'last_name': 'Doe',
            'role': 'farmer',
            'province': 'Western',
            'district': 'Colombo',
            'location': 'Village',
            'phone': '+94771234567'
        }
        request = self.factory.post('/api/auth/register/', data)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('user', response.data)
        self.assertIn('tokens', response.data)
        self.assertEqual(User.objects.count(), 1)

    def test_register_with_existing_username(self):
        """Test registering with existing username fails"""
        User.objects.create_user(username='existing', password='password', role='buyer', province="Western", district="Colombo", location="Village")
        
        view = RegisterView.as_view()
        data = {
            'username': 'existing',
            'password': 'password123',
            'email': 'new@example.com',
            'role': 'farmer',
            'province': 'Western',
            'district': 'Colombo',
            'location': 'Village'
        }
        request = self.factory.post('/api/auth/register/', data)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

class ProfileViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(
            username="testuser",
            password="password",
            role="farmer",
            province="Western",
            district="Colombo",
            location="Village",
            first_name="John",
            last_name="Doe"
        )

    def test_get_profile(self):
        """Test getting user profile"""
        view = ProfileView.as_view()
        request = self.factory.get('/api/profile/')
        force_authenticate(request, user=self.user)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], 'testuser')
        self.assertEqual(response.data['first_name'], 'John')

    def test_update_profile(self):
        """Test updating user profile"""
        view = ProfileView.as_view()
        data = {'first_name': 'Jane', 'location': 'New Village'}
        request = self.factory.patch('/api/profile/', data)
        force_authenticate(request, user=self.user)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, 'Jane')
        self.assertEqual(self.user.location, 'New Village')

class AdminUserListViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.admin = User.objects.create_user(username="admin", password="password", role="admin", province="Western", district="Colombo", location="Village", is_staff=True)
        self.user = User.objects.create_user(username="user", password="password", role="buyer", province="Western", district="Colombo", location="Village")

    def test_admin_can_list_users(self):
        """Test that admins can list all users"""
        view = AdminUserListView.as_view()
        request = self.factory.get('/api/admin/users/')
        force_authenticate(request, user=self.admin)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_non_admin_cannot_list_users(self):
        """Test that non-admins cannot list users"""
        view = AdminUserListView.as_view()
        request = self.factory.get('/api/admin/users/')
        force_authenticate(request, user=self.user)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

class AdminUserActionViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.admin = User.objects.create_user(username="admin", password="password", role="admin", province="Western", district="Colombo", location="Village", is_staff=True)
        self.user = User.objects.create_user(username="user", password="password", role="buyer", province="Western", district="Colombo", location="Village")

    def test_admin_can_verify_user(self):
        """Test that admin can verify a user"""
        view = AdminUserActionView.as_view()
        data = {'user_id': self.user.id, 'action': 'verify'}
        request = self.factory.patch('/api/admin/user-action/', data)
        force_authenticate(request, user=self.admin)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.is_verified)

    def test_admin_can_block_user(self):
        """Test that admin can block a user"""
        view = AdminUserActionView.as_view()
        data = {'user_id': self.user.id, 'action': 'block'}
        request = self.factory.patch('/api/admin/user-action/', data)
        force_authenticate(request, user=self.admin)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.is_blocked)

    def test_invalid_action_returns_error(self):
        """Test that invalid action returns error"""
        view = AdminUserActionView.as_view()
        data = {'user_id': self.user.id, 'action': 'invalid'}
        request = self.factory.patch('/api/admin/user-action/', data)
        force_authenticate(request, user=self.admin)
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
