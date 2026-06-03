from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.conf import settings
from .constants import CROPS, PROVINCES, DISTRICTS

@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    return Response({"status": "healthy", "version": "v1.0", "db": "sqlite"})

@api_view(['GET'])
@permission_classes([AllowAny])
def system_config(request):
    """Serves static dropdown data & PWA limits to Next.js frontend"""
    return Response({
        "crops": CROPS,
        "provinces": PROVINCES,
        "districts": DISTRICTS,
        "image_max_size_kb": 200,
        "languages": dict(settings.LANGUAGES),
        "pwa_offline_hours": 24
    })