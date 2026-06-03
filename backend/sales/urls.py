from django.urls import path
from .views import (
    CreateSaleView,
    SalesHistoryView,
    AdminStatsView,
    MySalesView,  # ✅ NEW
    MyPurchasesView,  # ✅ NEW
    UserStatsView,  # ✅ NEW
)

urlpatterns = [
    path('log/', CreateSaleView.as_view(), name='log-sale'),

    # ✅ NEW: Dedicated endpoints for cleaner frontend code
    path('my-sales/', MySalesView.as_view(), name='my-sales'),
    path('my-purchases/', MyPurchasesView.as_view(), name='my-purchases'),
    path('user-stats/', UserStatsView.as_view(), name='user-stats'),

    # Legacy endpoint (keep for backward compatibility)
    path('history/', SalesHistoryView.as_view(), name='sales-history'),

    path('admin/stats/', AdminStatsView.as_view(), name='admin-stats'),
]