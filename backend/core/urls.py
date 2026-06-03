from django.urls import path
from .views import health_check, system_config

urlpatterns = [
    path('health/', health_check, name='health-check'),
    path('config/', system_config, name='system-config'),
]