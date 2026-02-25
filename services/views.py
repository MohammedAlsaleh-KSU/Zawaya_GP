from django.shortcuts import render
from rest_framework import generics, permissions, status
from .models import DesignRequest, Proposal
from .serializers import DesignRequestSerializer, ProposalSerializer
from users.models import Customer, Designer
from rest_framework.response import Response
from rest_framework.views import APIView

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
# Submit Offer
class SubmitOfferView(generics.CreateAPIView):
    queryset = Proposal.objects.all()
    serializer_class = ProposalSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        # Automatically attach the logged-in Designer to this proposal
        designer_profile = Designer.objects.get(user=self.request.user)
        serializer.save(designer=designer_profile)

# Accept Offer
class AcceptOfferView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, proposal_id):
        try:
            # Find the specific proposal
            proposal = Proposal.objects.get(id=proposal_id)
            design_request = proposal.request

            # SECURITY CHECK: Only the Customer who created the request can accept an offer
            current_customer = Customer.objects.get(user=request.user)
            if design_request.customer != current_customer:
                return Response({"error": "You are not authorized to accept this offer."}, status=status.HTTP_403_FORBIDDEN)

            # 1. Update the Proposal status
            proposal.status = 'accepted'
            proposal.save()

            # 2. Update the main Design Request status
            design_request.status = 'in_progress'
            design_request.save()

            # (Future task: Trigger Notifications here)

            return Response({"message": "Offer accepted successfully! Project is now in progress."}, status=status.HTTP_200_OK)

        except Proposal.DoesNotExist:
            return Response({"error": "Proposal not found."}, status=status.HTTP_404_NOT_FOUND)
        except Customer.DoesNotExist:
            return Response({"error": "Only customers can accept offers."}, status=status.HTTP_400_BAD_REQUEST)