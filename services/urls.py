from django.urls import path
from rest_framework import views
from .views import (
    CreateDesignRequestView,
    OpenRequestsListView,
    MyRequestsListView,
    SubmitOfferView,
    AcceptOfferView,
    GenerateRoomBundleView,
    GenerateRoomImageView,
    TileMatchView,
)
from .vendor_catalog import (
    VendorCatalogMetaView,
    VendorFurnitureDetailView,
    VendorFurnitureListCreateView,
    VendorTileDetailView,
    VendorTileListCreateView,
)

urlpatterns = [
    path('request/create/', CreateDesignRequestView.as_view(), name='create-request'),
    path('requests/open/', OpenRequestsListView.as_view(), name='list-open-requests'),
    path('requests/mine/', MyRequestsListView.as_view(), name='list-my-requests'),
    path('offer/submit/', SubmitOfferView.as_view(), name='submit-offer'),
    path('offer/<int:proposal_id>/accept/', AcceptOfferView.as_view(), name='accept-offer'),
    path('ai-furniture/bundle/', GenerateRoomBundleView.as_view(), name='generate_bundle'),
    path('ai-furniture/generate/', GenerateRoomImageView.as_view(), name='generate_image'),
    path('tile-match/', TileMatchView.as_view(), name='tile_match'),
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