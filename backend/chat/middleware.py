from channels.middleware import BaseMiddleware
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from urllib.parse import parse_qs

User = get_user_model()

@database_sync_to_async
def get_user(token_key):
    try:
        # Validate the token
        access_token = AccessToken(token_key)
        # Get user ID from token
        user_id = access_token['user_id']
        # Fetch user from DB
        return User.objects.get(id=user_id)
    except (InvalidToken, TokenError, User.DoesNotExist):
        return None

class JWTAuthMiddleware(BaseMiddleware):
    """
    Custom middleware to authenticate WebSocket connections using JWT.
    Expects token in query string: ws://localhost:8000/ws/chat/1/?token=<access_token>
    """
    async def __call__(self, scope, receive, send):
        # Parse query string
        query_string = scope.get('query_string', b'').decode()
        query_params = parse_qs(query_string)
        
        # Extract token
        token_list = query_params.get('token', [])
        token = token_list[0] if token_list else None

        if token:
            scope['user'] = await get_user(token)
        else:
            scope['user'] = None # Or AnonymousUser if you prefer
            
        return await super().__call__(scope, receive, send)