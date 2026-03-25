from django.shortcuts import render
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from .models import DesignRequest, Proposal
from .serializers import DesignRequestSerializer, ProposalSerializer
from .permissions import IsCustomer, IsDesigner
from users.models import Customer, Designer
from rest_framework.response import Response
from rest_framework.views import APIView


class CreateDesignRequestView(generics.CreateAPIView):
    queryset = DesignRequest.objects.all()
    serializer_class = DesignRequestSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def perform_create(self, serializer):
        # Auto-assign the logged-in user as the 'customer'
        customer_profile = Customer.objects.get(user=self.request.user)
        serializer.save(customer=customer_profile)


class OpenRequestsListView(generics.ListAPIView):
    serializer_class = DesignRequestSerializer
    permission_classes = [permissions.IsAuthenticated, IsDesigner]

    def get_queryset(self):
        # Filter: Only show requests that are 'open' (waiting for proposals)
        return DesignRequest.objects.filter(status='open').order_by('-created_at')


class MyRequestsListView(generics.ListAPIView):
    """List all design requests created by the logged-in customer, including their proposals."""
    serializer_class = DesignRequestSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def get_queryset(self):
        customer_profile = Customer.objects.get(user=self.request.user)
        return DesignRequest.objects.filter(customer=customer_profile).order_by('-created_at')


class SubmitOfferView(generics.CreateAPIView):
    queryset = Proposal.objects.all()
    serializer_class = ProposalSerializer
    permission_classes = [permissions.IsAuthenticated, IsDesigner]

    def perform_create(self, serializer):
        designer_profile = Designer.objects.get(user=self.request.user)
        design_request = serializer.validated_data["request"]

        if design_request.status != "open":
            raise ValidationError(
                {"request": "This design request is no longer open for new proposals."}
            )

        if Proposal.objects.filter(
            request=design_request,
            designer=designer_profile,
            status="pending",
        ).exists():
            raise ValidationError(
                {"non_field_errors": ["You already have a pending proposal for this request."]}
            )

        serializer.save(designer=designer_profile)


class AcceptOfferView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def post(self, request, proposal_id):
        try:
            # Find the specific proposal
            proposal = Proposal.objects.get(id=proposal_id)
            design_request = proposal.request

            # SECURITY CHECK: Only the Customer who created the request can accept an offer
            current_customer = Customer.objects.get(user=request.user)
            if design_request.customer != current_customer:
                return Response({"error": "You are not authorized to accept this offer."}, status=status.HTTP_403_FORBIDDEN)

            if design_request.status != "open":
                return Response(
                    {"error": "This request is no longer open. An offer may already have been accepted."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if proposal.status != "pending":
                return Response(
                    {"error": "This proposal can no longer be accepted."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            proposal.status = "accepted"
            proposal.save()

            design_request.status = "in_progress"
            design_request.save()

            Proposal.objects.filter(request=design_request, status="pending").exclude(
                id=proposal.id
            ).update(status="rejected")

            # (Future task: Trigger Notifications here)

            return Response({"message": "Offer accepted successfully! Project is now in progress."}, status=status.HTTP_200_OK)

        except Proposal.DoesNotExist:
            return Response({"error": "Proposal not found."}, status=status.HTTP_404_NOT_FOUND)
        except Customer.DoesNotExist:
            return Response({"error": "Only customers can accept offers."}, status=status.HTTP_400_BAD_REQUEST)