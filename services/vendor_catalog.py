"""
Vendor-only CRUD for TileProduct and FurnitureItem catalog rows.
"""
import json
import logging

from django.shortcuts import get_object_or_404
from rest_framework import generics, serializers, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from users.models import Vendor
from .models import FurnitureItem, Theme, TileProduct, RoomType
from .permissions import IsVendor

logger = logging.getLogger(__name__)


def _parse_id_csv(value):
    if value is None or value == "":
        return []
    if isinstance(value, list):
        return [int(x) for x in value if str(x).strip().isdigit()]
    s = str(value).strip()
    if s.startswith("["):
        try:
            arr = json.loads(s)
            return [int(x) for x in arr]
        except (json.JSONDecodeError, TypeError, ValueError):
            return []
    return [int(x.strip()) for x in s.split(",") if x.strip().isdigit()]


def _refresh_tile_index():
    try:
        from services.tile_engine import build_index

        build_index()
    except Exception as e:
        logger.warning("Tile index rebuild failed: %s", e)


class VendorTileSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = TileProduct
        fields = [
            "id",
            "name",
            "supplier",
            "category",
            "color",
            "price",
            "image",
            "image_url",
        ]
        read_only_fields = ["id", "image_url"]

    def get_image_url(self, obj):
        request = self.context.get("request")
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return None

    def validate(self, attrs):
        if self.instance is None:
            req = self.context.get("request")
            if not attrs.get("image") and not (req and req.FILES.get("image")):
                raise serializers.ValidationError(
                    {"image": "Image is required for new tiles."}
                )
        return attrs

    def create(self, validated_data):
        vendor = self.context["vendor"]
        validated_data["vendor"] = vendor
        if not validated_data.get("supplier"):
            validated_data["supplier"] = vendor.company_name or vendor.user.username
        return super().create(validated_data)

    def update(self, instance, validated_data):
        vendor = self.context["vendor"]
        if not validated_data.get("supplier"):
            validated_data["supplier"] = vendor.company_name or vendor.user.username
        return super().update(instance, validated_data)


class VendorFurnitureSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    themes = serializers.SerializerMethodField(read_only=True)
    room_types = serializers.SerializerMethodField(read_only=True)
    theme_ids = serializers.CharField(write_only=True, required=False, allow_blank=True)
    room_type_ids = serializers.CharField(
        write_only=True, required=False, allow_blank=True
    )

    class Meta:
        model = FurnitureItem
        fields = [
            "id",
            "name",
            "category",
            "price",
            "image",
            "image_url",
            "themes",
            "room_types",
            "theme_ids",
            "room_type_ids",
        ]
        read_only_fields = ["id", "image_url", "themes", "room_types"]

    def get_image_url(self, obj):
        request = self.context.get("request")
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return None

    def get_themes(self, obj):
        return [{"id": t.id, "name": t.name} for t in obj.themes.all()]

    def get_room_types(self, obj):
        return [{"id": r.id, "name": r.name} for r in obj.room_types.all()]

    def validate(self, attrs):
        req = self.context.get("request")
        if self.instance is None:
            if not attrs.get("image") and not (req and req.FILES.get("image")):
                raise serializers.ValidationError(
                    {"image": "Image is required for new furniture items."}
                )
        return attrs

    def create(self, validated_data):
        theme_ids = _parse_id_csv(validated_data.pop("theme_ids", ""))
        room_type_ids = _parse_id_csv(validated_data.pop("room_type_ids", ""))
        vendor = self.context["vendor"]
        validated_data["vendor"] = vendor
        obj = FurnitureItem.objects.create(**validated_data)
        if theme_ids:
            obj.themes.set(Theme.objects.filter(id__in=theme_ids))
        else:
            obj.themes.set(Theme.objects.filter(name__in=["Modern", "Classic"]))
        if room_type_ids:
            obj.room_types.set(RoomType.objects.filter(id__in=room_type_ids))
        else:
            obj.room_types.set(RoomType.objects.filter(name="Living Room"))
        return obj

    def update(self, instance, validated_data):
        theme_raw = validated_data.pop("theme_ids", None)
        room_raw = validated_data.pop("room_type_ids", None)
        for k, v in validated_data.items():
            setattr(instance, k, v)
        instance.save()
        if theme_raw is not None:
            theme_ids = _parse_id_csv(theme_raw)
            instance.themes.set(Theme.objects.filter(id__in=theme_ids))
        if room_raw is not None:
            room_type_ids = _parse_id_csv(room_raw)
            instance.room_types.set(RoomType.objects.filter(id__in=room_type_ids))
        return instance


class VendorCatalogMetaView(APIView):
    permission_classes = [IsAuthenticated, IsVendor]

    def get(self, request):
        return Response(
            {
                "themes": [
                    {"id": t.id, "name": t.name}
                    for t in Theme.objects.all().order_by("name")
                ],
                "room_types": [
                    {"id": r.id, "name": r.name}
                    for r in RoomType.objects.all().order_by("name")
                ],
            }
        )


class VendorTileListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated, IsVendor]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    serializer_class = VendorTileSerializer

    def get_queryset(self):
        return TileProduct.objects.filter(vendor__user=self.request.user).order_by(
            "name"
        )

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["vendor"] = Vendor.objects.get(user=self.request.user)
        return ctx

    def perform_create(self, serializer):
        serializer.save()
        _refresh_tile_index()


class VendorTileDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated, IsVendor]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    serializer_class = VendorTileSerializer
    lookup_field = "pk"

    def get_queryset(self):
        return TileProduct.objects.filter(vendor__user=self.request.user)

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["vendor"] = Vendor.objects.get(user=self.request.user)
        ctx["partial"] = self.request.method in ("PATCH", "PUT")
        return ctx

    def perform_update(self, serializer):
        serializer.save()
        _refresh_tile_index()

    def perform_destroy(self, instance):
        super().perform_destroy(instance)
        _refresh_tile_index()


class VendorFurnitureListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated, IsVendor]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    serializer_class = VendorFurnitureSerializer

    def get_queryset(self):
        return FurnitureItem.objects.filter(vendor__user=self.request.user).order_by(
            "name"
        )

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["vendor"] = Vendor.objects.get(user=self.request.user)
        return ctx


class VendorFurnitureDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated, IsVendor]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    serializer_class = VendorFurnitureSerializer
    lookup_field = "pk"

    def get_queryset(self):
        return FurnitureItem.objects.filter(vendor__user=self.request.user)

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["vendor"] = Vendor.objects.get(user=self.request.user)
        ctx["partial"] = self.request.method in ("PATCH", "PUT")
        return ctx
