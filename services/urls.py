from django.urls import path
from .views import CreateDesignRequestView, OpenRequestsListView

urlpatterns = [
    path('request/create/', CreateDesignRequestView.as_view(), name='create-request'),
    path('requests/open/', OpenRequestsListView.as_view(), name='list-open-requests'),
]