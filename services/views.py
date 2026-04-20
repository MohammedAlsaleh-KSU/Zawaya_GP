from django.shortcuts import render
from django.conf import settings as django_settings
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from .models import DesignRequest, Proposal
from .serializers import DesignRequestSerializer, ProposalSerializer
from .permissions import IsCustomer, IsDesigner
from users.models import Customer, Designer
from rest_framework.response import Response
from rest_framework.views import APIView
import random
import base64
import uuid
import os
import time
from django.core.files.base import ContentFile
from django.http import JsonResponse
from rest_framework.decorators import api_view
from .models import FurnitureItem
from google import genai
from google.genai import types
from PIL import Image
import io

class GenerateRoomBundleView(APIView):
    """
    API View to generate an AI prompt and intelligently select matching furniture bundles.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, *args, **kwargs):
        theme = request.query_params.get('theme', 'Modern')
        room_type = request.query_params.get('room_type', 'Living Room')
        max_price = request.query_params.get('max_price', None)

        available_items = FurnitureItem.objects.filter(
            themes__name=theme,
            room_types__name=room_type
        )
        if max_price:
            available_items = available_items.filter(price__lte=float(max_price))

        bundle = []

        if room_type == 'Living Room':
            # --- THE ANCHOR (Sofa/Armchair) ---
            sofas = list(available_items.filter(category='Sofas & armchairs'))
            anchor_item = None
            if sofas:
                anchor_item = random.choice(sofas)
                bundle.append(anchor_item)

            # Extract the Series Name (e.g., "KIVIK 3-seat sofa" -> "KIVIK")
            anchor_series = anchor_item.name.split()[0].upper() if anchor_item else ""

            # --- THE STORAGE (TV Stands/Cabinets) ---
            storage_qs = available_items.filter(category__in=['TV & media furniture', 'Cabinets & cupboards'])
            if storage_qs.exists():
                # Try to find a piece of storage from the exact same IKEA series
                matching_storage = [s for s in storage_qs if anchor_series in s.name.upper()]
                
                if matching_storage and anchor_series:
                    bundle.append(random.choice(matching_storage))
                else:
                    # Fallback to a random item within the correct theme if no series match exists
                    bundle.append(random.choice(list(storage_qs)))

            # --- THE TABLE (Coffee Tables/Desks) ---
            tables_qs = available_items.filter(category__in=['Tables & desks', 'Chairs'])
            if tables_qs.exists():
                matching_tables = [t for t in tables_qs if anchor_series in t.name.upper()]
                
                if matching_tables and anchor_series:
                    bundle.append(random.choice(matching_tables))
                else:
                    bundle.append(random.choice(list(tables_qs)))

        furniture_names = ", ".join([item.name for item in bundle])
        ai_prompt = (
            f"You are an interior design renderer. Transform this empty room into a {theme} styled {room_type.lower()}. "
            f"Place ONLY these exact IKEA furniture pieces: {furniture_names}. "
            f"Do NOT add any other furniture, decorations, plants, rugs, curtains, artwork, or objects not listed. "
            f"Keep the room's original walls, floor, ceiling, windows, and lighting exactly as they are. "
            f"The result must look like a real photograph, not an illustration."
        )

        # 4. Return the data using DRF's native Response object
        response_data = {
            "theme": theme,
            "room_type": room_type,
            "ai_ready_prompt": ai_prompt,
            "selected_items": [
                {
                    "id": item.id,
                    "name": item.name,
                    "category": item.category,
                    "price": float(item.price) if item.price is not None else None,
                    "image_url": request.build_absolute_uri(item.image.url) if item.image else None,
                }
                for item in bundle
            ]
        }

        return Response(response_data, status=status.HTTP_200_OK)
class GenerateRoomImageView(APIView):
    """
    Accepts an empty room image + theme/room_type, calls Gemini to stage it,
    saves the result, and returns the generated image URL + furniture bundle.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        room_image = request.FILES.get('image')
        theme = request.data.get('theme', 'Modern')
        room_type = request.data.get('room_type', 'Living Room')
        max_price = request.data.get('max_price', None)

        if not room_image:
            return Response({'error': 'No image provided.'}, status=status.HTTP_400_BAD_REQUEST)

        available_items = FurnitureItem.objects.filter(
            themes__name=theme,
            room_types__name=room_type
        )
        if max_price:
            available_items = available_items.filter(price__lte=float(max_price))
        bundle = []
        if room_type == 'Living Room':
            sofas = list(available_items.filter(category='Sofas & armchairs'))
            anchor_item = None
            if sofas:
                anchor_item = random.choice(sofas)
                bundle.append(anchor_item)
            anchor_series = anchor_item.name.split()[0].upper() if anchor_item else ""

            storage_qs = available_items.filter(category__in=['TV & media furniture', 'Cabinets & cupboards'])
            if storage_qs.exists():
                matching = [s for s in storage_qs if anchor_series in s.name.upper()]
                bundle.append(random.choice(matching if matching and anchor_series else list(storage_qs)))

            tables_qs = available_items.filter(category__in=['Tables & desks', 'Chairs'])
            if tables_qs.exists():
                matching = [t for t in tables_qs if anchor_series in t.name.upper()]
                bundle.append(random.choice(matching if matching and anchor_series else list(tables_qs)))

        furniture_names = ", ".join([item.name for item in bundle])

        # Read room image bytes once — reused in both Gemini calls
        room_image.seek(0)
        room_bytes = room_image.read()
        room_pil   = Image.open(io.BytesIO(room_bytes)).convert('RGB')

        # --- Call Gemini ---
        try:
            client = genai.Client(api_key=django_settings.GEMINI_API_KEY)

            # ── STEP 1: Ask Gemini to describe the room in precise visual detail ──
            # We use the fast text model (no image output needed here).
            # This description becomes a hard anchor for step 2 so the generative
            # model knows exactly what architectural elements must be preserved.
            desc_resp = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=[
                    types.Part.from_bytes(data=room_bytes, mime_type='image/jpeg'),
                    (
                        "Describe this empty room in precise visual detail for a 3D artist who must "
                        "recreate it exactly. Cover: wall materials/colors/textures, floor type/color/grain, "
                        "ceiling height/finish/lighting fixtures, window size/position/frame style, "
                        "exact camera angle and height, perspective distortion, and ambient light direction. "
                        "Be as specific as possible. Output only the description, no commentary."
                    )
                ]
            )
            room_description = desc_resp.text.strip()

            # ── STEP 2: Generate staged room using description + room image + products ──
            contents = []

            intro = (
                f"TASK: Add furniture to an existing room photo. Do NOT redesign the room.\n\n"

                f"EXACT ROOM DESCRIPTION (reproduce every detail below faithfully):\n"
                f"{room_description}\n\n"

                f"The first image below is that exact room — use it as your pixel-level reference.\n"
                f"Preserve every element described above IDENTICALLY:\n"
                f"  - Same camera position, height, angle, and lens perspective\n"
                f"  - Same wall texture, color, and material\n"
                f"  - Same floor color, grain direction, and surface sheen\n"
                f"  - Same ceiling, lighting fixtures, windows, and all architectural details\n\n"

                f"The following {len(bundle)} images are the ONLY furniture items to add:\n"
            )
            for i, item in enumerate(bundle, 1):
                intro += f"  {i}. {item.name} ({item.category})\n"

            intro += (
                f"\nPLACEMENT RULES:\n"
                f"  - Place all {len(bundle)} items naturally in the room, scaled correctly\n"
                f"  - Match shadows and reflections to the room's existing lighting direction\n"
                f"  - Do NOT add anything else: no rugs, plants, art, lamps, cushions, curtains\n"
                f"  - Do NOT change walls, floor, ceiling, windows, or camera angle\n"
                f"  - Output must look like a professional real-estate staging photograph\n"
            )

            contents.append(intro)
            contents.append(room_pil)

            for item in bundle:
                if item.image:
                    try:
                        contents.append(f"Furniture item — {item.name} ({item.category}):")
                        contents.append(Image.open(item.image.path))
                    except Exception:
                        pass

            # Model priority list — best room preservation first.
            # Falls back automatically on 503 (overloaded).
            IMAGE_MODELS = [
                'gemini-3.1-flash-image-preview',
                'gemini-3-pro-image-preview',
                'nano-banana-pro-preview',
                'gemini-2.5-flash-image',        # last resort
            ]

            response = None
            last_error = None
            for model_name in IMAGE_MODELS:
                for attempt in range(2):  # 2 retries per model
                    try:
                        response = client.models.generate_content(
                            model=model_name,
                            contents=contents,
                            config=types.GenerateContentConfig(
                                response_modalities=['TEXT', 'IMAGE']
                            )
                        )
                        break
                    except Exception as e:
                        last_error = e
                        if '503' in str(e) or 'UNAVAILABLE' in str(e):
                            time.sleep(3 * (attempt + 1))
                            continue
                        raise  # non-503 fails immediately
                if response is not None:
                    break  # got a response, stop trying models

            if response is None:
                raise last_error

            # Extract generated image from response
            generated_image_url = None
            for part in response.candidates[0].content.parts:
                if part.inline_data is not None:
                    image_data = part.inline_data.data
                    file_name = f"generated/{uuid.uuid4().hex}.jpg"
                    full_path = os.path.join(django_settings.MEDIA_ROOT, file_name)
                    os.makedirs(os.path.dirname(full_path), exist_ok=True)
                    with open(full_path, 'wb') as f:
                        f.write(image_data)
                    generated_image_url = request.build_absolute_uri(
                        django_settings.MEDIA_URL + file_name
                    )
                    break

            if not generated_image_url:
                return Response({'error': 'Gemini did not return an image.'}, status=status.HTTP_502_BAD_GATEWAY)

        except Exception as e:
            return Response({'error': f'AI generation failed: {str(e)}'}, status=status.HTTP_502_BAD_GATEWAY)

        return Response({
            'theme': theme,
            'room_type': room_type,
            'generated_image_url': generated_image_url,
            'furniture_placed': furniture_names,
            'selected_items': [
                {
                    'id': item.id,
                    'name': item.name,
                    'category': item.category,
                    'price': float(item.price) if item.price is not None else None,
                    'image_url': request.build_absolute_uri(item.image.url) if item.image else None,
                }
                for item in bundle
            ]
        }, status=status.HTTP_200_OK)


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