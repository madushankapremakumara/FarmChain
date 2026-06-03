from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import MarketPrice
from .serializers import MarketPriceSerializer, PriceUpdateSerializer

class MarketPriceListView(generics.ListAPIView):
    serializer_class = MarketPriceSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = MarketPrice.objects.all()
        crop = self.request.query_params.get('crop')
        location = self.request.query_params.get('location')
        if crop: qs = qs.filter(crop_name__icontains=crop)
        if location: qs = qs.filter(market_location__icontains=location)
        return qs

class AdminPriceUpdateView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, *args, **kwargs):
        serializer = PriceUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance, created = MarketPrice.objects.update_or_create(
            crop_name=serializer.validated_data['crop_name'],
            market_location=serializer.validated_data['market_location'],
            defaults={'price_per_kg': serializer.validated_data['price_per_kg'], 'updated_by': request.user}
        )
        
        # Trigger price update notification for all active farmers
        try:
            from notifications.utils import notify
            from users.models import User
            farmers = User.objects.filter(role='farmer', is_active=True)
            crop_name = serializer.validated_data['crop_name']
            price = serializer.validated_data['price_per_kg']
            location = serializer.validated_data['market_location']
            for farmer in farmers:
                notify(
                    user=farmer,
                    notif_type='price',
                    title="Market Price Update",
                    message=f"New price for {crop_name} at {location}: Rs. {price}/kg."
                )
        except Exception as e:
            pass

        status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(MarketPriceSerializer(instance).data, status=status_code)

# This view handles GET, PUT, PATCH, and DELETE for a single price entry
class MarketPriceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = MarketPrice.objects.all()
    serializer_class = MarketPriceSerializer
    permission_classes = [permissions.IsAdminUser] # Only admins can edit/delete