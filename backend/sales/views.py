from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Q, Sum, Count, F
from .models import Sale
from .serializers import SaleSerializer


class CreateSaleView(generics.CreateAPIView):
    serializer_class = SaleSerializer
    permission_classes = [permissions.IsAuthenticated]


class MySalesView(generics.ListAPIView):
    """GET /api/sales/my-sales/ - Sales where current user is the FARMER (selling)"""
    serializer_class = SaleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Sale.objects.filter(
            farmer=self.request.user
        ).select_related('listing', 'buyer', 'farmer').order_by('-sold_at')


class MyPurchasesView(generics.ListAPIView):
    """GET /api/sales/my-purchases/ - Sales where current user is the BUYER (purchasing)"""
    serializer_class = SaleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Sale.objects.filter(
            buyer=self.request.user
        ).select_related('listing', 'buyer', 'farmer').order_by('-sold_at')


class SalesHistoryView(generics.ListAPIView):
    """GET /api/sales/history/ - All sales involving current user (legacy endpoint)"""
    serializer_class = SaleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Sale.objects.filter(
            Q(buyer=user) | Q(farmer=user)
        ).select_related('listing', 'buyer', 'farmer').order_by('-sold_at')


class UserStatsView(APIView):
    """GET /api/sales/user-stats/ - Stats for current user (farmer or buyer)"""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user

        if user.role == 'farmer':
            # Farmer stats: revenue from sales (sum of final_price * quantity_sold)
            sales = Sale.objects.filter(farmer=user)
            stats = {
                'total_sales': sales.count(),
                'total_revenue': float(sales.aggregate(total=Sum(F('final_price') * F('quantity_sold')))['total'] or 0),
                'total_quantity': float(sales.aggregate(qty=Sum('quantity_sold'))['qty'] or 0),
                'average_price': float(
                    sales.aggregate(avg=Sum('final_price') / Count('id'))['avg'] or 0) if sales.exists() else 0,
            }
        elif user.role == 'buyer':
            # Buyer stats: spending on purchases (sum of final_price * quantity_sold)
            purchases = Sale.objects.filter(buyer=user)
            stats = {
                'total_purchases': purchases.count(),
                'total_spent': float(purchases.aggregate(total=Sum(F('final_price') * F('quantity_sold')))['total'] or 0),
                'total_quantity': float(purchases.aggregate(qty=Sum('quantity_sold'))['qty'] or 0),
                'average_price': float(
                    purchases.aggregate(avg=Sum('final_price') / Count('id'))['avg'] or 0) if purchases.exists() else 0,
            }
        else:
            stats = {
                'total_sales': 0,
                'total_revenue': 0,
                'total_quantity': 0,
                'average_price': 0,
            }

        return Response(stats, status=status.HTTP_200_OK)


class AdminStatsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request, *args, **kwargs):
        stats = {
            "total_sales": Sale.objects.count(),
            "total_revenue": float(Sale.objects.aggregate(total=Sum(F('final_price') * F('quantity_sold')))['total'] or 0),
            "active_farmers": Sale.objects.values('farmer').distinct().count(),
            "active_buyers": Sale.objects.values('buyer').distinct().count(),
            "completed_deals": Sale.objects.filter(payment_status='completed').count(),
        }
        return Response(stats, status=status.HTTP_200_OK)