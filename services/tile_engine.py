"""
Tile Similarity Engine — DINOv2 + NumPy top-k search

DINOv2 turns each image into a 768-dim embedding. Catalog vectors are L2-normalized
so cosine similarity equals the dot product. We use NumPy for nearest-neighbor search
instead of FAISS to avoid loading a second OpenMP runtime (libomp): PyTorch and
faiss-cpu each ship libomp on macOS, which triggers a fatal abort in OpenMP when
both are loaded (see __kmp_register_library_startup).

FLOW:
  1. build_index() — run whenever the tile catalog changes (management command).
  2. search(image_bytes, k=10) — embed query, dot-product against catalog, top-k.
"""

import os
import io
import numpy as np
import torch
from PIL import Image as PILImage
from transformers import AutoImageProcessor, AutoModel
from django.conf import settings

# Single-thread PyTorch + BLAS — fewer surprises with Django's dev autoreloader on macOS.
torch.set_num_threads(1)
try:
    torch.set_num_interop_threads(1)
except RuntimeError:
    pass

# ── Model config ──────────────────────────────────────────────────────────────
DINOV2_MODEL  = 'facebook/dinov2-base'
EMBEDDING_DIM = 768
TILE_EMBEDDINGS_PATH = os.path.join(settings.BASE_DIR, 'tile_embeddings.npy')
TILE_IDS_PATH = os.path.join(settings.BASE_DIR, 'tile_ids.npy')
# Legacy FAISS file — not loaded at runtime (OpenMP conflict with PyTorch).
LEGACY_FAISS_PATH = os.path.join(settings.BASE_DIR, 'tile_faiss.index')

# Singleton — loaded once per process
_processor = None
_model = None
_embeddings = None  # (N, EMBEDDING_DIM) float32, row L2-normalized
_tile_ids = None     # (N,) int — row i corresponds to TileProduct id _tile_ids[i]


def _normalize_l2_rows(matrix: np.ndarray) -> np.ndarray:
    """L2-normalize each row in-place (same effect as faiss.normalize_L2)."""
    norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    np.maximum(norms, 1e-12, out=norms)
    matrix = matrix.astype(np.float32, copy=False)
    matrix /= norms
    return matrix


def _load_model():
    global _processor, _model
    if _processor is None:
        print('[TileEngine] Loading DINOv2 model...')
        _processor = AutoImageProcessor.from_pretrained(DINOV2_MODEL)
        _model = AutoModel.from_pretrained(DINOV2_MODEL)
        _model.eval()
        _model.to(torch.device('cpu'))
        print('[TileEngine] DINOv2 ready.')


def embed_image(image_bytes: bytes) -> np.ndarray:
    """Run one image through DINOv2; return 768-dim float32 embedding."""
    _load_model()
    pil_img = PILImage.open(io.BytesIO(image_bytes)).convert('RGB')
    inputs = _processor(images=pil_img, return_tensors='pt')
    inputs = {k: v.to('cpu') for k, v in inputs.items()}
    with torch.no_grad():
        outputs = _model(**inputs)
    embedding = (
        outputs.last_hidden_state[:, 0, :].squeeze().detach().cpu().float().numpy()
    )
    return embedding.astype(np.float32)


def _migrate_embeddings_from_db() -> bool:
    """
    Build tile_embeddings.npy from DB bytes + existing tile_ids.npy.
    Avoids importing FAISS (OpenMP) and avoids re-running DINOv2.
    """
    from services.models import TileProduct

    if not os.path.exists(TILE_IDS_PATH):
        return False
    ids = np.load(TILE_IDS_PATH)
    rows = []
    for tid in ids.tolist():
        try:
            tile = TileProduct.objects.get(id=int(tid))
        except TileProduct.DoesNotExist:
            return False
        if not tile.embedding:
            return False
        vec = np.frombuffer(tile.embedding, dtype=np.float32)
        if vec.size != EMBEDDING_DIM:
            return False
        rows.append(vec)
    matrix = np.stack(rows).astype(np.float32)
    _normalize_l2_rows(matrix)
    np.save(TILE_EMBEDDINGS_PATH, matrix)
    print(f'[TileEngine] Wrote {TILE_EMBEDDINGS_PATH} from DB ({matrix.shape[0]} tiles).')
    return True


def load_index():
    """
    Load catalog embeddings and tile IDs from disk.
    If only legacy FAISS + tile_ids exist, try one-time migration from DB embeddings.
    """
    global _embeddings, _tile_ids

    if os.path.exists(TILE_EMBEDDINGS_PATH) and os.path.exists(TILE_IDS_PATH):
        _embeddings = np.load(TILE_EMBEDDINGS_PATH)
        _tile_ids = np.load(TILE_IDS_PATH)
        print(f'[TileEngine] Tile embedding matrix loaded — {_embeddings.shape[0]} tiles.')
        return True

    if os.path.exists(TILE_IDS_PATH) and not os.path.exists(TILE_EMBEDDINGS_PATH):
        if _migrate_embeddings_from_db():
            _embeddings = np.load(TILE_EMBEDDINGS_PATH)
            _tile_ids = np.load(TILE_IDS_PATH)
            return True
        print(
            '[TileEngine] Missing tile_embeddings.npy. Run: '
            'python manage.py build_tile_index'
        )
        if os.path.exists(LEGACY_FAISS_PATH):
            print(
                '[TileEngine] (Legacy tile_faiss.index is ignored at runtime due to '
                'PyTorch + FAISS OpenMP conflict on macOS.)'
            )
        return False

    return False


def build_index():
    """
    Embed all TileProduct images and save NumPy catalog + tile IDs.
    Run: python manage.py build_tile_index
    """
    from services.models import TileProduct

    _load_model()

    tiles = list(TileProduct.objects.all())
    if not tiles:
        print('[TileEngine] No tiles in DB. Import tiles first.')
        return

    print(f'[TileEngine] Embedding {len(tiles)} tiles...')

    embeddings = []
    valid_ids = []

    for i, tile in enumerate(tiles):
        try:
            img_path = tile.image.path
            with open(img_path, 'rb') as f:
                emb = embed_image(f.read())

            tile.embedding = emb.tobytes()
            tile.save(update_fields=['embedding'])

            embeddings.append(emb)
            valid_ids.append(tile.id)
            print(f'  [{i+1}/{len(tiles)}] {tile.name[:50]}')
        except Exception as e:
            print(f'  SKIP {tile.id}: {e}')

    if not embeddings:
        print('[TileEngine] No embeddings generated.')
        return

    matrix = np.stack(embeddings).astype(np.float32)
    _normalize_l2_rows(matrix)

    np.save(TILE_EMBEDDINGS_PATH, matrix)
    np.save(TILE_IDS_PATH, np.array(valid_ids))

    global _embeddings, _tile_ids
    _embeddings = matrix
    _tile_ids = np.array(valid_ids)

    if os.path.exists(LEGACY_FAISS_PATH):
        try:
            os.remove(LEGACY_FAISS_PATH)
            print('[TileEngine] Removed legacy tile_faiss.index (unused).')
        except OSError:
            pass

    print(f'[TileEngine] Index built — {matrix.shape[0]} tiles. Saved to disk.')


def search(image_bytes: bytes, k: int = 10):
    """
    Top-k most similar tiles by cosine similarity (returns similarity 0–100).
    """
    global _embeddings, _tile_ids

    if _embeddings is None:
        if not load_index():
            raise RuntimeError(
                'Tile index not built yet. Run: python manage.py build_tile_index'
            )

    n = _embeddings.shape[0]
    if n == 0:
        raise RuntimeError('Tile index is empty.')

    query_emb = embed_image(image_bytes).astype(np.float32).reshape(-1)
    qn = query_emb / max(float(np.linalg.norm(query_emb)), 1e-12)
    sims = _embeddings @ qn

    k_actual = min(k, n)
    if k_actual <= 0:
        return []

    if k_actual >= n:
        order = np.argsort(-sims)
    else:
        part = np.argpartition(-sims, k_actual - 1)[:k_actual]
        order = part[np.argsort(-sims[part])]

    from services.models import TileProduct
    results = []
    for pos in order[:k_actual]:
        pos = int(pos)
        tile_id = int(_tile_ids[pos])
        similarity = round(float(sims[pos]) * 100, 1)
        try:
            tile = TileProduct.objects.get(id=tile_id)
            results.append({
                'tile_id': tile_id,
                'similarity': similarity,
                'tile': tile,
            })
        except TileProduct.DoesNotExist:
            continue

    return results
