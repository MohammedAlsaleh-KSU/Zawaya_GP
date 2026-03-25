from django.urls import path
from .views import (
    CreateDesignRequestView,
    OpenRequestsListView,
    MyRequestsListView,
    SubmitOfferView,
    AcceptOfferView,
)

urlpatterns = [
    path('request/create/', CreateDesignRequestView.as_view(), name='create-request'),
    path('requests/open/', OpenRequestsListView.as_view(), name='list-open-requests'),
    path('requests/mine/', MyRequestsListView.as_view(), name='list-my-requests'),
    path('offer/submit/', SubmitOfferView.as_view(), name='submit-offer'),
    path('offer/<int:proposal_id>/accept/', AcceptOfferView.as_view(), name='accept-offer'),
]