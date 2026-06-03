from rest_framework.views import exception_handler
from rest_framework.response import Response
import logging

logger = logging.getLogger(__name__)

def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        logger.error(f"Unhandled exception: {str(exc)}", exc_info=True, extra={'request': context.get('request')})
        return Response(
            {"error": "Internal server error", "detail": "An unexpected error occurred."},
            status=500
        )
    # Standardize error shape for Next.js error parsing
    if isinstance(response.data, dict):
        error_msg = response.data.get("detail", "Validation failed")
        response.data = {"error": error_msg, "errors": response.data}
    else:
        response.data = {"error": "Validation failed", "errors": response.data}
    return response