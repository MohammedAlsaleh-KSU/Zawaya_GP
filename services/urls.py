from django.urls import path
from .views import (
    CreateDesignRequestView,
    OpenRequestsListView,
    MyRequestsListView,
    SubmitOfferView,
    AcceptOfferView,
    GenerateRoomBundleView,
    GenerateRoomImageView,
    TileMatchView,
    ApproveDesignView,
    RejectDesignView,
    MyProposalsListView,
    DeliverDesignView,
    CustomerRaiseDisputeView,
    RaiseDisputeView,
)
from .vendor_catalog import (
    VendorCatalogMetaView,
    VendorFurnitureDetailView,
    VendorFurnitureListCreateView,
    VendorTileDetailView,
    VendorTileListCreateView,
)

urlpatterns = [
    # --- Make My Design ---
    path('request/create/', CreateDesignRequestView.as_view(), name='create-request'),
    path('requests/open/', OpenRequestsListView.as_view(), name='list-open-requests'),
    path('requests/mine/', MyRequestsListView.as_view(), name='list-my-requests'),
    path('offer/submit/', SubmitOfferView.as_view(), name='submit-offer'),
    path('offer/<int:proposal_id>/accept/', AcceptOfferView.as_view(), name='accept-offer'),
    path('requests/<int:request_id>/approve/', ApproveDesignView.as_view(), name='approve-design'),
    path('requests/<int:request_id>/reject/', RejectDesignView.as_view(), name='reject-design'),
    path('my-proposals/', MyProposalsListView.as_view(), name='my_proposals_list'),
    path('requests/<int:request_id>/deliver/', DeliverDesignView.as_view(), name='deliver_design'),
    path('requests/<int:request_id>/dispute/', CustomerRaiseDisputeView.as_view(), name='customer_raise_dispute'),
    path('requests/<int:request_id>/designer-dispute/', RaiseDisputeView.as_view(), name='designer_raise_dispute'),
    # --- AI Features ---
    path('ai-furniture/bundle/', GenerateRoomBundleView.as_view(), name='generate_bundle'),
    path('ai-furniture/generate/', GenerateRoomImageView.as_view(), name='generate_image'),
    path('tile-match/', TileMatchView.as_view(), name='tile_match'),
    
    # --- Vendor ---
    path('vendor/catalog/meta/', VendorCatalogMetaView.as_view(), name='vendor_catalog_meta'),
    path('vendor/tiles/', VendorTileListCreateView.as_view(), name='vendor_tiles'),
    path('vendor/tiles/<int:pk>/', VendorTileDetailView.as_view(), name='vendor_tile_detail'),
    path(
        'vendor/furniture/',
        VendorFurnitureListCreateView.as_view(),
        name='vendor_furniture',
    ),
    path(
        'vendor/furniture/<int:pk>/',
        VendorFurnitureDetailView.as_view(),
        name='vendor_furniture_detail',
    ),
]