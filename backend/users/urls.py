from django.urls import path
from .views import RegisterView, ProfileView, AdminUserListView, AdminUserActionView

urlpatterns = [
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/profile/', ProfileView.as_view(), name='profile'),
    path('admin/users/', AdminUserListView.as_view(), name='admin-users-list'),
    path('admin/users/action/', AdminUserActionView.as_view(), name='admin-users-action'),
]