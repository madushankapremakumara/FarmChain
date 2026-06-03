from rest_framework import generics, permissions, filters, status, serializers
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import Listing
from .serializers import ListingSerializer

class IsFarmerOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user.is_authenticated and getattr(request.user, 'role', None) == 'farmer'

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.farmer == request.user or request.user.is_staff

class ListingListCreateView(generics.ListCreateAPIView):
    serializer_class = ListingSerializer
    permission_classes = [IsFarmerOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['crop_name', 'district', 'status']
    ordering_fields = ['price_per_kg', 'quantity_kg', 'created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        # Allow admins to see all, farmers see their own listings (including sold), others see only active
        if self.request.user.is_staff:
            return Listing.objects.all()
        if self.request.user.role == 'farmer':
            return Listing.objects.filter(farmer=self.request.user)
        return Listing.objects.filter(status='active')

    def perform_create(self, serializer):
        if self.request.user.role != 'farmer':
            raise serializers.ValidationError({"error": "Only farmers can post listings."})
        serializer.save(farmer=self.request.user)

class ListingDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ListingSerializer
    permission_classes = [IsFarmerOrReadOnly]
    lookup_field = 'pk'

    def get_queryset(self):
        return Listing.objects.all()

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        # Allow marking as sold
        if request.data.get('status') == 'sold' and instance.status == 'active':
            pass 
        return super().partial_update(request, *args, **kwargs)