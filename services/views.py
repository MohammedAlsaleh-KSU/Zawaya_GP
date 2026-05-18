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
from .models import FurnitureItem, TileProduct
from google import genai
from google.genai import types
from PIL import Image
import io


def _downscale_pil_image(im: Image.Image, max_side: int) -> Image.Image:
    """Resize so longest edge is at most max_side (keeps aspect ratio)."""
    im = im.convert("RGB")
    w, h = im.size
    if max(w, h) <= max_side:
        return im
    scale = max_side / float(max(w, h))
    nw, nh = int(w * scale), int(h * scale)
    return im.resize((nw, nh), Image.Resampling.LANCZOS)


def _prepare_room_image_for_gemini(raw_bytes: bytes, max_side: int = 1280) -> tuple[bytes, Image.Image]:
    """
    Camera photos are often 3000–4000px; Gemini is much faster on ~1k–1.3k edges.
    Returns (jpeg_bytes, RGB PIL image) for both API steps.
    """
    im = Image.open(io.BytesIO(raw_bytes))
    im = _downscale_pil_image(im, max_side)
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=87, optimize=True)
    return buf.getvalue(), im


# ── Tile Matching ─────────────────────────────────────────────────────────────

class TileMatchView(APIView):
    """
    POST /api/services/tile-match/

    Upload a tile photo → get top 10 visually similar tiles from the catalog.

    Form-data:
      image  (file)  — tile photo, JPG or PNG, max 5MB

    Response:
      {
        "results": [
          {
            "rank": 1,
            "similarity": 94.2,
            "tile": {
              "id": 12,
              "name": "White Marble Floor Tile",
              "category": "Marble",
              "color": "White",
              "price": 220.0,
              "supplier": "Sample Supplier",
              "image_url": "http://..."
            }
          },
          ...
        ]
      }
    """
    permission_classes = [permissions.AllowAny]

    MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

    def post(self, request, *args, **kwargs):
        tile_image = request.FILES.get('image')

        if not tile_image:
            return Response(
                {'error': 'No image provided. Send a tile photo as form-data field "image".'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate format — all common image types (FR-1.2)
        allowed = [
            'image/jpeg', 'image/jpg', 'image/png',
            'image/webp', 'image/bmp', 'image/tiff', 'image/tif',
            'image/heic', 'image/heif',
        ]
        if tile_image.content_type not in allowed:
            return Response(
                {'error': 'Invalid format. Accepted formats: JPG, PNG, WebP, BMP, TIFF, HEIC.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate size (≤ 5 MB per FR-1.2)
        if tile_image.size > self.MAX_FILE_SIZE:
            return Response(
                {'error': f'Image too large ({tile_image.size // (1024*1024)}MB). Maximum is 5MB.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        tile_image.seek(0)
        image_bytes = tile_image.read()

        try:
            from services.tile_engine import search, load_index
            # Fetch extra candidates so deduplication still yields 10 unique types
            matches = search(image_bytes, k=60)
        except RuntimeError as e:
            # Index not built yet — return helpful message instead of crash
            tile_count = TileProduct.objects.count()
            if tile_count == 0:
                return Response(
                    {'error': 'Tile catalog is empty. Please contact support.'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE
                )
            return Response(
                {'error': 'Tile index not ready. Please try again in a moment.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        except Exception as e:
            return Response({'error': f'Tile matching failed: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        if not matches:
            # Fallback: return all tiles sorted by category if search returns nothing
            fallback_tiles = TileProduct.objects.filter(image__isnull=False)[:10]
            if not fallback_tiles:
                return Response(
                    {'error': 'No tiles in catalog. Please contact support.'},
                    status=status.HTTP_404_NOT_FOUND
                )
            return Response({
                'results': [
                    {
                        'rank': i + 1,
                        'similarity': 0.0,
                        'tile': {
                            'id':        t.id,
                            'name':      t.name,
                            'category':  t.category,
                            'color':     t.color,
                            'price':     float(t.price) if t.price else None,
                            'supplier':  t.supplier,
                            'image_url': request.build_absolute_uri(t.image.url),
                        }
                    }
                    for i, t in enumerate(fallback_tiles)
                ],
                'note': 'Showing catalog samples — similarity search unavailable.'
            }, status=status.HTTP_200_OK)

        # Deduplicate by VISUAL content, not name. Catalog names are generic
        # ("Marble (Marble)"), so name-dedup both missed near-identical photos
        # AND wrongly collapsed genuinely different tiles. Instead: walk matches
        # best-first and skip any whose embedding is near-identical (cosine >
        # DEDUP_COS) to an already-chosen result. Embeddings are L2-normalized,
        # so dot product == cosine.
        import numpy as _np
        import services.tile_engine as _te
        DEDUP_COS = 0.985
        _idpos = {int(t): i for i, t in enumerate(_te._tile_ids)} if _te._tile_ids is not None else {}
        _chosen_vecs = []
        unique_matches = []
        for match in matches:
            pos = _idpos.get(int(match['tile_id']))
            if pos is None:
                continue
            v = _te._embeddings[pos]
            if any(float(_np.dot(v, c)) > DEDUP_COS for c in _chosen_vecs):
                continue  # near-identical to an already-shown tile
            _chosen_vecs.append(v)
            unique_matches.append(match)
            if len(unique_matches) == 10:
                break

        # Two-stage: the top-10 ABOVE are chosen purely by visual similarity
        # (unchanged). Now RE-RANK only those 10 by COLOR closeness to the
        # query — position-independent CIE-Lab (a,b) chroma histogram compared
        # by intersection. Only 11 tiny images are scored (query + 10), so
        # this is computed live; no cache, no index change.
        # Re-rank the 10 by a BLEND: visual stays primary so the best
        # look/texture match is never buried, color only refines the order.
        #   blended = VIS_W * visual + COL_W * color   (both normalized 0..1)
        VIS_W, COL_W = 0.65, 0.35
        try:
            _q_white = _te.white_signature(image_bytes)
            _near_white = _te.is_near_white(_q_white)
            _q_sig = None if _near_white else _te.color_signature(image_bytes)

            def _color_sim(m):
                """Color similarity in [0,1] — white path or chroma path."""
                try:
                    with open(m['tile'].image.path, 'rb') as _f:
                        raw = _f.read()
                except Exception:
                    return 0.0
                if _near_white:
                    d = _te.white_distance(_te.white_signature(raw), _q_white)
                    return 1.0 / (1.0 + d)            # d=0→1, decays smoothly
                return _te.color_intersection(_q_sig, _te.color_signature(raw))

            def _blended(m):
                vis = float(m['similarity']) / 100.0   # visual match 0..1
                return VIS_W * vis + COL_W * _color_sim(m)

            # ANCHOR rank 1 = the single best visual match (matches arrive in
            # visual order, so unique_matches[0] is it). It must never be
            # color-demoted. Re-rank only slots 2..N by the visual+color blend.
            if len(unique_matches) > 2:
                _head = unique_matches[0]
                _tail = sorted(unique_matches[1:], key=_blended, reverse=True)
                unique_matches = [_head] + _tail
        except Exception:
            pass  # any failure -> keep pure visual order

        results = []
        for rank, match in enumerate(unique_matches, start=1):
            tile = match['tile']
            supplier_label = tile.supplier
            if getattr(tile, "vendor_id", None) and tile.vendor:
                supplier_label = tile.vendor.company_name or supplier_label
            results.append({
                'rank':       rank,
                'similarity': match['similarity'],
                'tile': {
                    'id':        tile.id,
                    'name':      tile.name,
                    'category':  tile.category,
                    'color':     tile.color,
                    'price':     float(tile.price) if tile.price else None,
                    'supplier':  supplier_label,
                    'image_url': request.build_absolute_uri(tile.image.url) if tile.image else None,
                }
            })

        return Response({'results': results}, status=status.HTTP_200_OK)


class GenerateRoomBundleView(APIView):
    """
    GET /api/services/ai-furniture/bundle/
    Params: theme, room_type, budget (SAR)

    Picks 1 sofa, 1 chair, 1 large table, 1 small table,
    1 cabinet, 1 bookshelf, 1 carpet — all chosen near the budget target.
    Then runs a Gemini vibe-check: if any item clashes aesthetically,
    only that item is reselected (up to 3 rounds). Returns the final bundle.
    """
    permission_classes = [permissions.AllowAny]

    # Budget allocation per slot (must sum to 1.0)
    BUDGET_SPLITS = {
        'sofa':        0.30,
        'chair':       0.12,
        'large_table': 0.18,
        'small_table': 0.08,
        'cabinet':     0.12,
        'bookshelf':   0.10,
        'carpet':      0.10,
    }

    def _pick_near_budget(self, queryset, target_price, n=3):
        """Return one item whose price is closest to target_price."""
        items = list(queryset.filter(price__isnull=False))
        if not items:
            items = list(queryset)
        if not items:
            return None
        items.sort(key=lambda x: abs(float(x.price or 0) - target_price))
        return random.choice(items[:max(1, min(n, len(items)))])

    def _vibe_check(self, bundle, theme):
        """
        Send all bundle item images to Gemini.
        Returns (passed: bool, mismatched_slots: list[str])
        """
        try:
            client = genai.Client(api_key=django_settings.GEMINI_API_KEY)
            parts = []
            slot_order = []
            for slot, item in bundle.items():
                if item and item.image:
                    try:
                        with open(item.image.path, 'rb') as f:
                            img_bytes = f.read()
                        parts.append(types.Part.from_bytes(data=img_bytes, mime_type='image/jpeg'))
                        parts.append(types.Part.from_text(text=f'[{slot}]'))
                        slot_order.append(slot)
                    except Exception:
                        pass

            if not parts:
                return True, []

            parts.append(types.Part.from_text(text=(
                f"These are {len(slot_order)} furniture items meant to form a cohesive {theme}-style living room bundle. "
                f"Each image is labelled with its slot name in brackets. "
                f"Do they all match aesthetically as a set? "
                f"Reply ONLY with valid JSON, no markdown: "
                f'{{\"passes\": true or false, \"mismatched\": [\"slot_name\", ...]}} '
                f"where mismatched contains slot names (from {slot_order}) that clash with the overall style. "
                f"If all match, mismatched must be an empty list."
            )))

            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=[{'role': 'user', 'parts': parts}]
            )

            import json, re
            text = response.text.strip()
            match = re.search(r'\{.*\}', text, re.DOTALL)
            if match:
                result = json.loads(match.group())
                passes = result.get('passes', True)
                mismatched = result.get('mismatched', [])
                return passes, mismatched
        except Exception as e:
            print(f'[VibeCheck] Error: {e}')
        return True, []

    def get(self, request, *args, **kwargs):
        theme     = request.query_params.get('theme', 'Modern')
        room_type = request.query_params.get('room_type', 'Living Room')
        budget    = float(request.query_params.get('budget', 5000))

        base_qs = FurnitureItem.objects.filter(
            themes__name=theme,
            room_types__name=room_type
        )

        def pick(category_filter, slot):
            qs = base_qs.filter(**category_filter)
            target = budget * self.BUDGET_SPLITS[slot]
            return self._pick_near_budget(qs, target)

        # ── Fallback: if theme/room filter returns nothing, widen to all items ─
        def pick_with_fallback(category_filter, slot):
            item = pick(category_filter, slot)
            if item is None:
                # Widen — drop theme/room filter, keep only category
                qs = FurnitureItem.objects.filter(**category_filter)
                target = budget * self.BUDGET_SPLITS[slot]
                item = self._pick_near_budget(qs, target)
            return item

        # ── Initial selection ────────────────────────────────────────────────
        bundle = {
            'sofa':        pick_with_fallback({'category': 'Sofas & armchairs'}, 'sofa'),
            'chair':       pick_with_fallback({'category': 'Chairs'}, 'chair'),
            'large_table': pick_with_fallback({'image__icontains': 'tables/large'}, 'large_table'),
            'small_table': pick_with_fallback({'image__icontains': 'tables/small'}, 'small_table'),
            'cabinet':     pick_with_fallback({'category': 'Cabinets & cupboards'}, 'cabinet'),
            'bookshelf':   pick_with_fallback({'category': 'Bookshelves'}, 'bookshelf'),
            'carpet':      pick_with_fallback({'category': 'Carpets'}, 'carpet'),
        }

        # ── Hard fallback: if still None, warn but don't crash ───────────────
        missing = [slot for slot, item in bundle.items() if item is None]
        if missing:
            print(f'[BundleView] Warning: no items found for slots: {missing}')

        # ── Vibe-check loop (max 3 rounds) ───────────────────────────────────
        vibe_rounds = 0
        vibe_passed = False
        for _ in range(3):
            vibe_rounds += 1
            passed, mismatched = self._vibe_check(bundle, theme)
            if passed or not mismatched:
                vibe_passed = True
                break
            # Reselect only the clashing slots
            for slot in mismatched:
                if slot not in bundle:
                    continue
                cat_map = {
                    'sofa':        {'category': 'Sofas & armchairs'},
                    'chair':       {'category': 'Chairs'},
                    'large_table': {'image__icontains': 'tables/large'},
                    'small_table': {'image__icontains': 'tables/small'},
                    'cabinet':     {'category': 'Cabinets & cupboards'},
                    'bookshelf':   {'category': 'Bookshelves'},
                    'carpet':      {'category': 'Carpets'},
                }
                new_item = pick(cat_map[slot], slot)
                if new_item:
                    bundle[slot] = new_item

        items = [v for v in bundle.values() if v]
        total_price = sum(float(i.price) for i in items if i.price)
        furniture_names = ', '.join(i.name for i in items)

        ai_prompt = (
            f"You are an interior design renderer. Transform this empty room into a {theme} styled {room_type.lower()}. "
            f"Place ONLY these exact furniture pieces: {furniture_names}. "
            f"Do NOT add any other furniture, decorations, plants, artwork, or objects not listed. "
            f"Keep the room's original walls, floor, ceiling, windows, and lighting exactly as they are. "
            f"The result must look like a real photograph, not an illustration."
        )

        return Response({
            'theme':       theme,
            'room_type':   room_type,
            'budget':      budget,
            'total_price': round(total_price, 2),
            'vibe_check':  {'rounds': vibe_rounds, 'passed': vibe_passed},
            'ai_ready_prompt': ai_prompt,
            'selected_items': [
                {
                    'id':          item.id,
                    'slot':        slot,
                    'name':        item.name,
                    'category':    item.category,
                    'price':       float(item.price) if item.price else None,
                    'image_url':   request.build_absolute_uri(item.image.url) if item.image else None,
                    'vendor_name': item.vendor.company_name if getattr(item, 'vendor_id', None) and item.vendor else None,
                }
                for slot, item in bundle.items() if item
            ]
        }, status=status.HTTP_200_OK)
class GenerateRoomImageView(APIView):
    """
    Accepts an empty room image + theme/room_type, calls Gemini to stage it,
    saves the result, and returns the generated image URL + furniture bundle.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        room_image = request.FILES.get('image')
        theme     = request.data.get('theme', 'Modern')
        room_type = request.data.get('room_type', 'Living Room')
        budget    = request.data.get('budget', None)  # total SAR budget

        if not room_image:
            return Response({'error': 'No image provided.'}, status=status.HTTP_400_BAD_REQUEST)

        # ── Build 7-item bundle using same logic as GenerateRoomBundleView ─────
        budget_f = float(budget) if budget else 5000.0
        bundle_view = GenerateRoomBundleView()
        base_qs = FurnitureItem.objects.filter(
            themes__name=theme,
            room_types__name=room_type
        )

        def pick(category_filter, slot):
            qs = base_qs.filter(**category_filter)
            target = budget_f * GenerateRoomBundleView.BUDGET_SPLITS[slot]
            return bundle_view._pick_near_budget(qs, target)

        bundle_dict = {
            'sofa':        pick({'category': 'Sofas & armchairs'}, 'sofa'),
            'chair':       pick({'category': 'Chairs'}, 'chair'),
            'large_table': pick({'image__icontains': 'tables/large'}, 'large_table'),
            'small_table': pick({'image__icontains': 'tables/small'}, 'small_table'),
            'cabinet':     pick({'category': 'Cabinets & cupboards'}, 'cabinet'),
            'bookshelf':   pick({'category': 'Bookshelves'}, 'bookshelf'),
            'carpet':      pick({'category': 'Carpets'}, 'carpet'),
        }

        # Vibe-check loop (max 3 rounds)
        for _ in range(3):
            passed, mismatched = bundle_view._vibe_check(bundle_dict, theme)
            if passed or not mismatched:
                break
            cat_map = {
                'sofa':        {'category': 'Sofas & armchairs'},
                'chair':       {'category': 'Chairs'},
                'large_table': {'image__icontains': 'tables/large'},
                'small_table': {'image__icontains': 'tables/small'},
                'cabinet':     {'category': 'Cabinets & cupboards'},
                'bookshelf':   {'category': 'Bookshelves'},
                'carpet':      {'category': 'Carpets'},
            }
            for slot in mismatched:
                if slot in cat_map:
                    new_item = pick(cat_map[slot], slot)
                    if new_item:
                        bundle_dict[slot] = new_item

        bundle = [v for v in bundle_dict.values() if v]
        furniture_names = ", ".join([item.name for item in bundle])

        room_image.seek(0)
        raw_room_bytes = room_image.read()
        room_bytes, room_pil = _prepare_room_image_for_gemini(raw_room_bytes)

        fast = str(request.data.get("fast", "")).lower() in ("1", "true", "yes", "on")

        # --- Call Gemini ---
        try:
            client = genai.Client(api_key=django_settings.GEMINI_API_KEY)

            # STEP 1 (optional): Room caption anchors the image model. Skipping saves
            # one round trip (~few–30s) but can loosen architecture preservation.
            if fast:
                room_description = (
                    "Use the first attached image as the only source of truth for this room. "
                    "Preserve walls, floor, ceiling, windows, camera angle, and lighting exactly."
                )
            else:
                desc_resp = client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=[
                        types.Part.from_bytes(data=room_bytes, mime_type="image/jpeg"),
                        (
                            "Describe this empty room in precise visual detail for a 3D artist who must "
                            "recreate it exactly. Cover: wall materials/colors/textures, floor type/color/grain, "
                            "ceiling height/finish/lighting fixtures, window size/position/frame style, "
                            "exact camera angle and height, perspective distortion, and ambient light direction. "
                            "Be as specific as possible. Output only the description, no commentary."
                        ),
                    ],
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
                        ref = Image.open(item.image.path)
                        contents.append(_downscale_pil_image(ref, 768))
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

        total_price = round(sum(float(i.price) for i in bundle if i.price), 2)

        return Response({
            'theme': theme,
            'room_type': room_type,
            'budget': float(budget) if budget else None,
            'total_price': total_price,
            'generated_image_url': generated_image_url,
            'furniture_placed': furniture_names,
            'selected_items': [
                {
                    'id':          item.id,
                    'slot':        slot,
                    'name':        item.name,
                    'category':    item.category,
                    'price':       float(item.price) if item.price is not None else None,
                    'image_url':   request.build_absolute_uri(item.image.url) if item.image else None,
                    'vendor_name': item.vendor.company_name if getattr(item, 'vendor_id', None) and item.vendor else None,
                }
                for slot, item in bundle_dict.items() if item
            ]
        }, status=status.HTTP_200_OK)


#==================== Make My Design ====================


#______________________Customer______________________

# Customer - Create Request
class CreateDesignRequestView(generics.CreateAPIView):
    queryset = DesignRequest.objects.all()
    serializer_class = DesignRequestSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def perform_create(self, serializer):
        # Auto-assign the logged-in user as the 'customer'
        customer_profile = Customer.objects.get(user=self.request.user)
        serializer.save(customer=customer_profile)


# Customer - My Requests
class MyRequestsListView(generics.ListAPIView):
    serializer_class = DesignRequestSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def get_queryset(self):
        customer_profile = Customer.objects.get(user=self.request.user)
        return DesignRequest.objects.filter(customer=customer_profile).order_by('-created_at')


# Customer - Accept Offer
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

            

            return Response({"message": "Offer accepted successfully! Project is now in progress."}, status=status.HTTP_200_OK)

        except Proposal.DoesNotExist:
            return Response({"error": "Proposal not found."}, status=status.HTTP_404_NOT_FOUND)
        except Customer.DoesNotExist:
            return Response({"error": "Only customers can accept offers."}, status=status.HTTP_400_BAD_REQUEST)

# Customer - Approve Design
class ApproveDesignView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def post(self, request, request_id):
        try:
            current_customer = Customer.objects.get(user=request.user)
            design_request = DesignRequest.objects.get(id=request_id, customer=current_customer)

            # Ensure the project was delivered by the designer first
            if design_request.status != "delivered":
                return Response(
                    {"error": "Design must be delivered by the designer first before approval."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Mark the request as officially completed
            design_request.status = "completed"
            design_request.save()

            return Response({"message": "Design approved and marked as completed!"}, status=status.HTTP_200_OK)

        except DesignRequest.DoesNotExist:
            return Response({"error": "Design request not found or you are not authorized."}, status=status.HTTP_404_NOT_FOUND)


# Customer - Reject Design
class RejectDesignView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def post(self, request, request_id):
        try:
            current_customer = Customer.objects.get(user=request.user)
            design_request = DesignRequest.objects.get(id=request_id, customer=current_customer)

            # Ensure the design was delivered before it can be rejected
            if design_request.status != "delivered":
                return Response(
                    {"error": "You can only reject designs that have been delivered."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Send the project back to the designer for revision
            design_request.status = "in_progress"
            design_request.save()

            return Response({"message": "Design rejected. Project sent back to the designer for revision."}, status=status.HTTP_200_OK)

        except DesignRequest.DoesNotExist:
            return Response({"error": "Design request not found or unauthorized."}, status=status.HTTP_404_NOT_FOUND)


def _apply_dispute(design_request, message):
    """Validate and persist dispute details on a design request."""
    text = (message or "").strip()
    if len(text) < 10:
        raise ValidationError(
            {"message": ["Please describe the problem in at least 10 characters."]}
        )
    design_request.dispute_message = text
    design_request.status = "disputed"
    design_request.save(update_fields=["dispute_message", "status"])


# Customer - Raise Dispute
class CustomerRaiseDisputeView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def post(self, request, request_id):
        try:
            current_customer = Customer.objects.get(user=request.user)
            design_request = DesignRequest.objects.get(id=request_id, customer=current_customer)

            if design_request.status not in ["in_progress", "delivered"]:
                return Response(
                    {"error": "You can only dispute active or delivered projects."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                _apply_dispute(design_request, request.data.get("message"))
            except ValidationError as e:
                return Response(e.detail, status=status.HTTP_400_BAD_REQUEST)

            return Response({
                "message": "Dispute raised successfully. The admin will review the project and contact both parties."
            }, status=status.HTTP_200_OK)

        except DesignRequest.DoesNotExist:
            return Response({"error": "Design request not found or unauthorized."}, status=status.HTTP_404_NOT_FOUND)

#______________________Designer______________________

# Designer - Open Requests
class OpenRequestsListView(generics.ListAPIView):
    serializer_class = DesignRequestSerializer
    permission_classes = [permissions.IsAuthenticated, IsDesigner]

    def get_queryset(self):
        # Filter: Only show requests that are 'open' (waiting for proposals)
        return DesignRequest.objects.filter(status='open').order_by('-created_at')



# Designer - Submit Offer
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

        # Always persist contact fields: merge validated_data with raw JSON so a stale
        # process or DRF edge case cannot omit them while MySQL still has NOT NULL columns.
        initial = getattr(serializer, "initial_data", None) or {}
        vd = serializer.validated_data
        phone = (vd.get("contact_phone") or initial.get("contact_phone") or "").strip()
        email = (vd.get("contact_email") or initial.get("contact_email") or "").strip()
        if not phone:
            raise ValidationError(
                {"contact_phone": ["This field is required."]}
            )
        if not email:
            raise ValidationError(
                {"contact_email": ["This field is required."]}
            )
        serializer.save(
            designer=designer_profile,
            contact_phone=phone,
            contact_email=email,
        )


# Designer - Deliver Design
class DeliverDesignView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsDesigner]

    def post(self, request, request_id):
        try:
            current_designer = Designer.objects.get(user=request.user)
            
            # Ensure this designer owns the accepted proposal for this request
            proposal = Proposal.objects.get(request_id=request_id, designer=current_designer, status='accepted')
            design_request = proposal.request

            # Project must be in progress to be delivered
            if design_request.status != "in_progress":
                return Response(
                    {"error": "Design must be in progress to be delivered."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Mark as delivered waiting for customer approval
            design_request.status = "delivered"
            design_request.save()

            return Response({"message": "Design marked as delivered! Waiting for customer approval."}, status=status.HTTP_200_OK)

        except Proposal.DoesNotExist:
            return Response({"error": "You are not the assigned designer for this design or proposal not found."}, status=status.HTTP_403_FORBIDDEN)

# Designer - My Proposals
class MyProposalsListView(generics.ListAPIView):
    serializer_class = ProposalSerializer
    permission_classes = [permissions.IsAuthenticated, IsDesigner]

    def get_queryset(self):
        designer_profile = Designer.objects.get(user=self.request.user)
        # Return all proposals ordered by newest first
        return Proposal.objects.filter(designer=designer_profile).order_by('-created_at')


# Designer - Raise Dispute
class RaiseDisputeView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsDesigner]

    def post(self, request, request_id):
        try:
            current_designer = Designer.objects.get(user=request.user)
            
            # Ensure this designer owns the accepted proposal for this request
            proposal = Proposal.objects.get(request_id=request_id, designer=current_designer, status='accepted')
            design_request = proposal.request

            if design_request.status not in ["in_progress", "delivered"]:
                return Response(
                    {"error": "You can only dispute active or delivered projects."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                _apply_dispute(design_request, request.data.get("message"))
            except ValidationError as e:
                return Response(e.detail, status=status.HTTP_400_BAD_REQUEST)

            return Response({
                "message": "Dispute raised successfully. The admin will review the project and contact both parties."
            }, status=status.HTTP_200_OK)

        except Proposal.DoesNotExist:
            return Response({"error": "You are not the assigned designer for this project."}, status=status.HTTP_403_FORBIDDEN)
