"""
Tile Similarity Engine — DINOv2 visual embeddings + NumPy cosine top-k.

DINOv2 turns each image into a 768-dim [CLS] embedding. Catalog vectors are
L2-normalized so cosine similarity == dot product. NumPy is used for the
nearest-neighbour search instead of FAISS, because faiss-cpu and torch each
ship their own OpenMP runtime and loading both hard-crashes on macOS.

FLOW:
  1. build_index() — embed every TileProduct image; run on catalog change.
     (Set TILE_GPU=1 to use the GPU for this — fast, single process.)
  2. search(image_bytes, k=10) — embed query, cosine vs catalog, top-k.
"""

import os
import io
import numpy as np
import torch
from PIL import Image as PILImage
from transformers import AutoImageProcessor, AutoModel
from django.conf import settings

_cpu_count = os.cpu_count() or 1
torch.set_num_threads(_cpu_count)
try:
    torch.set_num_interop_threads(max(1, _cpu_count // 2))
except RuntimeError:
    pass

# Device selection.
#  - SERVING defaults to CPU on purpose: a CUDA context inside the Django dev
#    server on Windows breaks with "[WinError 233] No process is on the other
#    end of the pipe". CPU query embedding is ~1-2s — fine for serving, and
#    it's also what the macOS handoff uses.
#  - Index REBUILDS opt into the GPU with  TILE_GPU=1  (single process, fast).
_USE_GPU = os.environ.get('TILE_GPU') == '1' and torch.cuda.is_available()
_DEVICE = torch.device('cuda' if _USE_GPU else 'cpu')

# ── Model config ──────────────────────────────────────────────────────────────
DINOV2_MODEL  = 'facebook/dinov2-base'
EMBEDDING_DIM = 768
BUILD_BATCH_SIZE = 16   # images per DINOv2 forward pass during build_index

TILE_EMBEDDINGS_PATH = os.path.join(settings.BASE_DIR, 'tile_embeddings.npy')
TILE_IDS_PATH        = os.path.join(settings.BASE_DIR, 'tile_ids.npy')
# Legacy FAISS file — never loaded at runtime (OpenMP conflict with torch).
LEGACY_FAISS_PATH = os.path.join(settings.BASE_DIR, 'tile_faiss.index')

# Singletons — loaded once per process
_processor  = None
_model      = None
_embeddings = None   # (N, EMBEDDING_DIM) float32, rows L2-normalized
_tile_ids   = None   # (N,) int — row i → TileProduct id _tile_ids[i]


def _normalize_l2_rows(matrix: np.ndarray) -> np.ndarray:
    """L2-normalize each row in-place."""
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
        _model.to(_DEVICE)
        print(f'[TileEngine] DINOv2 ready on {_DEVICE}.')


def embed_image(image_bytes: bytes) -> np.ndarray:
    """Run one image through DINOv2; return the 768-dim [CLS] embedding."""
    _load_model()
    pil_img = PILImage.open(io.BytesIO(image_bytes)).convert('RGB')
    inputs = _processor(images=pil_img, return_tensors='pt')
    inputs = {k: v.to(_DEVICE) for k, v in inputs.items()}
    with torch.inference_mode():
        outputs = _model(**inputs)
    emb = outputs.last_hidden_state[:, 0, :].squeeze().cpu().float().numpy()
    return emb.astype(np.float32)


def _embed_batch(images_bytes: list) -> np.ndarray:
    """Run a batch of images through DINOv2; return (N, 768) [CLS] array."""
    _load_model()
    pil_imgs = [PILImage.open(io.BytesIO(b)).convert('RGB') for b in images_bytes]
    inputs = _processor(images=pil_imgs, return_tensors='pt')
    inputs = {k: v.to(_DEVICE) for k, v in inputs.items()}
    with torch.inference_mode():
        outputs = _model(**inputs)
    return outputs.last_hidden_state[:, 0, :].cpu().float().numpy().astype(np.float32)


def _migrate_embeddings_from_db() -> bool:
    """Rebuild tile_embeddings.npy from DB-stored embedding bytes + tile_ids.npy
    (avoids re-running DINOv2 if the .npy is missing but the DB has them)."""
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
    matrix = _normalize_l2_rows(np.stack(rows).astype(np.float32))
    np.save(TILE_EMBEDDINGS_PATH, matrix)
    print(f'[TileEngine] Wrote {TILE_EMBEDDINGS_PATH} from DB ({matrix.shape[0]}).')
    return True


def load_index():
    """Load catalog embeddings + tile IDs from disk (or migrate from DB)."""
    global _embeddings, _tile_ids

    if os.path.exists(TILE_EMBEDDINGS_PATH) and os.path.exists(TILE_IDS_PATH):
        _embeddings = np.load(TILE_EMBEDDINGS_PATH)
        _tile_ids = np.load(TILE_IDS_PATH)
        print(f'[TileEngine] Loaded {_embeddings.shape[0]} tile embeddings.')
        return True

    if os.path.exists(TILE_IDS_PATH) and not os.path.exists(TILE_EMBEDDINGS_PATH):
        if _migrate_embeddings_from_db():
            _embeddings = np.load(TILE_EMBEDDINGS_PATH)
            _tile_ids = np.load(TILE_IDS_PATH)
            return True
        print('[TileEngine] Missing tile_embeddings.npy. Run: '
              'python manage.py build_tile_index')
        return False

    return False


def build_index():
    """Embed every TileProduct image and save the NumPy catalog + tile IDs.
    Run: python manage.py build_tile_index   (prefix TILE_GPU=1 to use the GPU)"""
    from services.models import TileProduct
    from django.db import transaction

    _load_model()
    tiles = list(TileProduct.objects.all())
    if not tiles:
        print('[TileEngine] No tiles in DB. Import tiles first.')
        return

    total = len(tiles)
    print(f'[TileEngine] Embedding {total} tiles in batches of {BUILD_BATCH_SIZE}...')

    records = []
    for tile in tiles:
        try:
            with open(tile.image.path, 'rb') as f:
                records.append((tile, f.read()))
        except Exception as e:
            print(f'  SKIP {tile.id} (load): {e}')
    if not records:
        print('[TileEngine] No readable tile images.')
        return

    all_embs, all_tiles, done = [], [], 0
    for start in range(0, len(records), BUILD_BATCH_SIZE):
        batch = records[start:start + BUILD_BATCH_SIZE]
        b_tiles, b_bytes = zip(*batch)
        try:
            embs = _embed_batch(list(b_bytes))
        except Exception as e:
            print(f'  SKIP batch [{start}]: {e}')
            done += len(batch)
            continue
        for tile, emb in zip(b_tiles, embs):
            tile.embedding = emb.tobytes()
            all_embs.append(emb)
            all_tiles.append(tile)
        done += len(batch)
        print(f'  [{done}/{total}] embedded')

    if not all_embs:
        print('[TileEngine] No embeddings generated.')
        return

    with transaction.atomic():
        for tile in all_tiles:
            tile.save(update_fields=['embedding'])

    matrix    = _normalize_l2_rows(np.stack(all_embs).astype(np.float32))
    valid_ids = np.array([t.id for t in all_tiles])
    np.save(TILE_EMBEDDINGS_PATH, matrix)
    np.save(TILE_IDS_PATH, valid_ids)

    global _embeddings, _tile_ids
    _embeddings = matrix
    _tile_ids = valid_ids

    if os.path.exists(LEGACY_FAISS_PATH):
        try:
            os.remove(LEGACY_FAISS_PATH)
        except OSError:
            pass
    print(f'[TileEngine] Index built — {matrix.shape[0]} tiles. Saved to disk.')


def search(image_bytes: bytes, k: int = 10):
    """Top-k most visually similar tiles by cosine similarity (0–100)."""
    global _embeddings, _tile_ids

    if _embeddings is None:
        if not load_index():
            raise RuntimeError(
                'Tile index not built yet. Run: python manage.py build_tile_index'
            )

    n = _embeddings.shape[0]
    if n == 0:
        raise RuntimeError('Tile index is empty.')

    q = embed_image(image_bytes).astype(np.float32).reshape(-1)
    q = q / max(float(np.linalg.norm(q)), 1e-12)
    sims = _embeddings @ q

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
        try:
            tile = TileProduct.objects.get(id=tile_id)
        except TileProduct.DoesNotExist:
            continue
        results.append({
            'tile_id':    tile_id,
            'similarity': round(float(sims[pos]) * 100, 1),
            'tile':       tile,
        })
    return results
