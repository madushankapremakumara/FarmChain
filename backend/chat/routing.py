from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    # Normal chat routing
    re_path(r'ws/chat/requests/(?P<request_id>\w+)/$', consumers.ChatConsumer.as_asgi()),
    # Support chat routing
    re_path(r'ws/support/chat/$', consumers.SupportChatConsumer.as_asgi()),
]