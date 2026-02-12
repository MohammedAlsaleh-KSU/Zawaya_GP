from django.shortcuts import render
from rest_framework import generics, permissions
from .models import DesignRequest
from .serializers import DesignRequestSerializer
from users.models import Customer

class CreateDesignRequestView(generics.CreateAPIView):
    queryset = DesignRequest.objects.all()
    serializer_class = DesignRequestSerializer
    permission_classes = [permissions.IsAuthenticated] # Must be logged in

    def perform_create(self, serializer):
        # Auto-assign the logged-in user as the 'customer'
        # We assume the user has a related 'customer' profile
        customer_profile = Customer.objects.get(user=self.request.user)
        serializer.save(customer=customer_profile)
class OpenRequestsListView(generics.ListAPIView):
    serializer_class = DesignRequestSerializer
    permission_classes = [permissions.IsAuthenticated] 

    def get_queryset(self):
        # Filter: Only show requests that are 'open' (waiting for proposals)
        return DesignRequest.objects.filter(status='open').order_by('-created_at')
# Create your views here.
