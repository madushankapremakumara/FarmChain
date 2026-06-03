from django.urls import path
from .views import (
    RequestContactView,
    MyContactRequestsView,
    RespondToRequestView,
    ChatMessagesView,
    ImageUploadView,
    FinalPriceOfferView,
    RespondToFinalPriceView,
    ProcessPaymentView,
    SupportChatHistoryView,
    SupportChatSendView,
    SupportMarkReadView
)

urlpatterns = [
    path('requests/', RequestContactView.as_view(), name='create-request'),
    path('requests/my/', MyContactRequestsView.as_view(), name='my-requests'),
    path('requests/<int:request_id>/respond/', RespondToRequestView.as_view(), name='respond-request'),
    path('requests/<int:request_id>/messages/', ChatMessagesView.as_view(), name='chat-messages'),
    path('requests/<int:request_id>/upload-image/', ImageUploadView.as_view(), name='upload-image'),
    path('requests/<int:request_id>/final-price/', FinalPriceOfferView.as_view(), name='final-price-offer'),
    path('messages/<int:message_id>/respond-final-price/', RespondToFinalPriceView.as_view(), name='respond-final-price'),
    path('messages/<int:message_id>/process-payment/', ProcessPaymentView.as_view(), name='process-payment'),
    path('admin/support/chat/<int:user_id>/', SupportChatHistoryView.as_view(), name='support-chat-history'),
    path('admin/support/chat/', SupportChatSendView.as_view(), name='support-chat-send'),
    path('admin/support/chat/read/', SupportMarkReadView.as_view(), name='support-chat-read'),
]