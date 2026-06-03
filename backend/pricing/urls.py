from django.urls import path
# FIX: Added MarketPriceDetailView to imports
from .views import MarketPriceListView, AdminPriceUpdateView, MarketPriceDetailView

urlpatterns = [
    path('', MarketPriceListView.as_view(), name='price-list'),
    path('admin/update/', AdminPriceUpdateView.as_view(), name='admin-price-update'),
    # This route allows GET (view), PUT/PATCH (edit), and DELETE (remove) for a specific price ID
    path('<int:pk>/', MarketPriceDetailView.as_view(), name='price-detail'),
]