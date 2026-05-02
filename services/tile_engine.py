"""
Tile Similarity Engine — DINOv2 + FAISS

HOW IT WORKS:
─────────────
DINOv2 is a self-supervised vision model from Meta trained on 142M images.
It converts any image into a 768-number "fingerprint" (embedding) that captures
color, texture, pattern, and shape — without ever needing tile-specific training.

FAISS (Facebook AI Similarity Search) stores all those fingerprints and finds
the closest ones to a query in milliseconds, even across millions of images.

FLOW:
  1. build_index()    — run once whenever tile catalog changes
     - Load all TileProduct images
     - Pass each through DINOv2 → 768-dim embedding
     - Save embedding back to DB (BinaryField)
     - Build FAISS index in memory (and cache to disk)

  2. search(image_bytes, k=10)  — called per user request
     - Pass user's photo through DINOv2 → embedding
     - FAISS returns k nearest tile IDs + distances
     - Convert distances to similarity % (0–100)
     - Return ranked list of TileProduct records
"""

import os
import io
import numpy as np
import faiss
import torch
from PIL import Image as PILImage
from transformers import AutoImageProcessor, AutoModel
from django.conf import settings

# ── Model config ──────────────────────────────────────────────────────────────
DINOV2_MODEL  = 'facebook/dinov2-base'   # 768-dim, ~330MB download, best accuracy
EMBEDDING_DIM = 768
FAISS_INDEX_PATH = os.path.join(settings.BASE_DIR, 'tile_faiss.index')
TILE_IDS_PATH    = os.path.join(settings.BASE_DIR, 'tile_ids.npy')

# Singleton — loaded once per process
_processor = None
_model     = None
_index     = None
_tile_ids  = None   # numpy array mapping FAISS position → TileProduct.id


def _load_model():
    global _processor, _model
    if _processor is None:
        print('[TileEngine] Loading DINOv2 model...')
        _processor = AutoImageProcessor.from_pretrained(DINOV2_MODEL)
        _model     = AutoModel.from_pretrained(DINOV2_MODEL)
        _model.eval()
        print('[TileEngine] DINOv2 ready.')


def embed_image(image_bytes: bytes) -> np.ndarray:
    """
    Run one image through DINOv2 and return its 768-dim embedding (float32).
    This is the "fingerprint" of the image.
    """
    _load_model()
    pil_img = PILImage.open(io.BytesIO(image_bytes)).convert('RGB')
    inputs  = _processor(images=pil_img, return_tensors='pt')
    with torch.no_grad():
        outputs = _model(**inputs)
    # Use the [CLS] token — the global image representation
    embedding = outputs.last_hidden_state[:, 0, :].squeeze().numpy()
    return embedding.astype(np.float32)


def load_index():
    """
    Load the FAISS index and tile ID mapping from disk into memory.
    Called once at startup (or after build_index).
    Returns True if loaded, False if index doesn't exist yet.
    """
    global _index, _tile_ids
    if os.path.exists(FAISS_INDEX_PATH) and os.path.exists(TILE_IDS_PATH):
        _index    = faiss.read_index(FAISS_INDEX_PATH)
        _tile_ids = np.load(TILE_IDS_PATH)
        print(f'[TileEngine] FAISS index loaded — {_index.ntotal} tiles.')
        return True
    return False


def build_index():
    """
    Embed all TileProduct images and rebuild the FAISS index.
    Saves the index to disk and stores embeddings in the DB.
    Run this via the management command: python manage.py build_tile_index
    """
    from services.models import TileProduct

    _load_model()

    tiles = list(TileProduct.objects.all())
    if not tiles:
        print('[TileEngine] No tiles in DB. Import tiles first.')
        return

    print(f'[TileEngine] Embedding {len(tiles)} tiles...')

    embeddings = []
    valid_ids  = []

    for i, tile in enumerate(tiles):
        try:
            img_path = tile.image.path
            with open(img_path, 'rb') as f:
                emb = embed_image(f.read())

            # Save embedding to DB so we don't re-run model on restart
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

    # Normalize for cosine similarity (inner product on unit vectors = cosine)
    faiss.normalize_L2(matrix)

    # IndexFlatIP = exact inner product search (cosine after normalization)
    index = faiss.IndexFlatIP(EMBEDDING_DIM)
    index.add(matrix)

    faiss.write_index(index, FAISS_INDEX_PATH)
    np.save(TILE_IDS_PATH, np.array(valid_ids))

    global _index, _tile_ids
    _index    = index
    _tile_ids = np.array(valid_ids)

    print(f'[TileEngine] Index built — {index.ntotal} tiles. Saved to disk.')


def search(image_bytes: bytes, k: int = 10):
    """
    Find the top-k most similar tiles to the uploaded image.

    Returns a list of dicts:
      [
        {
          'tile_id':    <int>,
          'similarity': <float 0-100>,   # e.g. 92.4
          'tile':       <TileProduct>,
        },
        ...
      ]
    """
    global _index, _tile_ids

    if _index is None:
        if not load_index():
            raise RuntimeError(
                'Tile index not built yet. Run: python manage.py build_tile_index'
            )

    if _index.ntotal == 0:
        raise RuntimeError('Tile index is empty.')

    # Embed the query image
    query_emb = embed_image(image_bytes).reshape(1, -1)
    faiss.normalize_L2(query_emb)

    # Search — returns cosine similarities (0 to 1) and positions
    k_actual = min(k, _index.ntotal)
    scores, positions = _index.search(query_emb, k_actual)

    from services.models import TileProduct
    results = []
    for score, pos in zip(scores[0], positions[0]):
        if pos < 0:
            continue
        tile_id    = int(_tile_ids[pos])
        similarity = round(float(score) * 100, 1)   # 0–100 %
        try:
            tile = TileProduct.objects.get(id=tile_id)
            results.append({
                'tile_id':    tile_id,
                'similarity': similarity,
                'tile':       tile,
            })
        except TileProduct.DoesNotExist:
            continue

    return results
