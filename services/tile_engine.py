"""
Tile Similarity Engine — DINOv2 visual embeddings + color histogram re-ranking

Matching is a two-stage blend:
  1. DINOv2 cosine similarity (texture / shape / pattern) — 35% weight
  2. Hue histogram intersection (color) — 65% weight

Color intentionally dominates so that a beige query doesn't surface dark-grey tiles
with similar patterns. The hue histogram ignores near-neutral pixels (saturation < 0.15)
so white/grey/black tiles are handled by brightness instead.

FLOW:
  1. build_index() — embed all tiles AND extract color histograms; run on catalog change.
  2. search(image_bytes, k=10) — embed query, pull top-200 visual candidates,
     re-rank by blended color+visual score, return top-k.
"""

import os
import io
import numpy as np
import torch
from PIL import Image as PILImage
from transformers import AutoImageProcessor, AutoModel
from concurrent.futures import ThreadPoolExecutor
from django.conf import settings

import os as _os
_cpu_count = _os.cpu_count() or 1
torch.set_num_threads(_cpu_count)
try:
    torch.set_num_interop_threads(max(1, _cpu_count // 2))
except RuntimeError:
    pass

# Device selection.
#  - SERVING defaults to CPU on purpose: a CUDA context inside the Django dev
#    server on Windows breaks with "[WinError 233] No process is on the other
#    end of the pipe". CPU query embedding is ~1-2s — fine for serving, and
#    it's what the macOS handoff uses anyway.
#  - Index REBUILDS opt into the GPU with  TILE_GPU=1  (set only when running
#    build_tile_index), which is fast and runs in a plain single process.
_USE_GPU = os.environ.get('TILE_GPU') == '1' and torch.cuda.is_available()
_DEVICE = torch.device('cuda' if _USE_GPU else 'cpu')

# ── Model config ──────────────────────────────────────────────────────────────
DINOV2_MODEL  = 'facebook/dinov2-base'
# Embedding = [ L2(CLS token) | L2(mean of patch tokens) ] -> 2*768 = 1536.
# The CLS token carries global/semantic content; the mean of the patch tokens
# carries fine repeated texture (veining, speckle, grout) which [CLS] alone
# blurs out. Concatenating the two normalized halves makes cosine similarity a
# balanced blend of "same kind of tile" + "same surface pattern" — markedly
# better for tile look-alike search than [CLS] only.
EMBEDDING_DIM = 1536

# Color descriptor = a downsampled CIE-Lab "thumbnail". The image is shrunk to
# a COLOR_THUMB x COLOR_THUMB grid in Lab space and flattened. This keeps BOTH
# the dominant color AND the coarse spatial layout (veins, grout lines, speckle),
# and Euclidean distance in Lab approximates how different two colors actually
# look to the human eye. Far more reliable than marginal L/a/b histograms, which
# discard joint-color and layout information.
COLOR_THUMB    = 12                          # grid size (12x12 cells)
COLOR_CHROMA_W = 3.5                          # weight a/b (color) over L (brightness)
COLOR_DESC_LEN = COLOR_THUMB * COLOR_THUMB * 3
COLOR_HIST_BINS = COLOR_THUMB                 # back-compat alias (unused arithmetic)

TILE_EMBEDDINGS_PATH  = os.path.join(settings.BASE_DIR, 'tile_embeddings.npy')
TILE_IDS_PATH         = os.path.join(settings.BASE_DIR, 'tile_ids.npy')
TILE_COLOR_HISTS_PATH = os.path.join(settings.BASE_DIR, 'tile_color_hists.npy')
BUILD_BATCH_SIZE = 16   # images per DINOv2 forward pass during build_index
# Legacy FAISS file — not loaded at runtime (OpenMP conflict with PyTorch).
LEGACY_FAISS_PATH = os.path.join(settings.BASE_DIR, 'tile_faiss.index')

# Blend weights — color dominates; visual only breaks ties within a color family
COLOR_WEIGHT  = 0.0    # 100% visual — pattern/material/texture only
VISUAL_WEIGHT = 1.0

# Singleton — loaded once per process
_processor    = None
_model        = None
_embeddings   = None   # (N, EMBEDDING_DIM) float32, row L2-normalized
_tile_ids     = None   # (N,) int — row i → TileProduct id _tile_ids[i]
_color_hists  = None   # (N, COLOR_HIST_BINS) float32, normalized hue histograms


def _normalize_l2_rows(matrix: np.ndarray) -> np.ndarray:
    """L2-normalize each row in-place (same effect as faiss.normalize_L2)."""
    norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    np.maximum(norms, 1e-12, out=norms)
    matrix = matrix.astype(np.float32, copy=False)
    matrix /= norms
    return matrix


def _extract_color_hist(image_bytes: bytes) -> np.ndarray:
    """
    Lab color-thumbnail descriptor — the SAME representation for every image.

    The image is downsampled to a COLOR_THUMB x COLOR_THUMB grid and converted to
    CIE-Lab. Each cell keeps its (L, a, b) so the descriptor encodes BOTH:
      - dominant color   (a near-uniform white tile → every cell ≈ white)
      - coarse layout     (veins, grout lines, speckle → cell-to-cell variation)

    Euclidean distance between two such descriptors approximates the perceptual
    color difference (Lab is roughly perceptually uniform), so white-vs-orange is
    a large distance and white-vs-white a small one — unlike marginal L/a/b
    histograms, which discard joint color + layout and confuse the two.

    The a/b (chroma) channels are scaled by COLOR_CHROMA_W so color family
    dominates ranking over brightness, while L still separates white from black.
    Values are scaled to ~[0,1]; absolute offsets are irrelevant (only pairwise
    differences are used downstream). Returns float32 of length COLOR_DESC_LEN.
    """
    lab = (
        PILImage.open(io.BytesIO(image_bytes))
        .convert('RGB')
        .resize((COLOR_THUMB, COLOR_THUMB), PILImage.LANCZOS)
        .convert('LAB')
    )
    arr = np.asarray(lab, dtype=np.float32) / 255.0   # (T,T,3) in ~[0,1]
    L = arr[:, :, 0]
    a = (arr[:, :, 1] - 0.5) * COLOR_CHROMA_W          # center neutral, weight chroma
    b = (arr[:, :, 2] - 0.5) * COLOR_CHROMA_W
    desc = np.stack([L, a, b], axis=2).reshape(-1)
    return desc.astype(np.float32)


# ── Position-independent color signature (used to RE-RANK the top 10) ──────────
# Proper CIE-Lab joint (a,b) chroma histogram + coarse lightness histogram.
# Position-independent (it's a distribution, not a grid) and computed in true
# perceptual Lab — measures "same palette in similar proportions" regardless of
# where the veining/pattern sits. Compare two signatures with histogram
# intersection: sum(min(p, q)) -> 1.0 identical, 0.0 disjoint.
_AB_BINS = 16          # (a,b) chroma grid
_AB_RANGE = 80.0       # clip a,b to [-80, 80] (covers real surface colors)
_L_BINS = 8            # coarse lightness
_CHROMA_MIX = 0.80     # color family weighted over brightness in the signature

_SRGB_TO_XYZ = np.array([[0.4124, 0.3576, 0.1805],
                         [0.2126, 0.7152, 0.0722],
                         [0.0193, 0.1192, 0.9505]], dtype=np.float32)
_D65 = np.array([0.95047, 1.0, 1.08883], dtype=np.float32)


def color_signature(image_bytes: bytes) -> np.ndarray:
    """Normalized [ 0.8*(a,b)-chroma-hist | 0.2*L-hist ] in true CIE-Lab.
    Sums to 1.0; compare two with histogram intersection (np.minimum().sum())."""
    img = (PILImage.open(io.BytesIO(image_bytes)).convert('RGB')
           .resize((96, 96), PILImage.LANCZOS))
    rgb = np.asarray(img, dtype=np.float32) / 255.0
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    xyz = (lin.reshape(-1, 3) @ _SRGB_TO_XYZ.T) / _D65
    e, k = 0.008856, 903.3
    f = np.where(xyz > e, np.cbrt(xyz), (k * xyz + 16) / 116.0)
    L = 116.0 * f[:, 1] - 16.0
    a = 500.0 * (f[:, 0] - f[:, 1])
    b = 200.0 * (f[:, 1] - f[:, 2])

    ai = np.clip(((a + _AB_RANGE) / (2 * _AB_RANGE) * _AB_BINS), 0, _AB_BINS - 1).astype(np.int32)
    bi = np.clip(((b + _AB_RANGE) / (2 * _AB_RANGE) * _AB_BINS), 0, _AB_BINS - 1).astype(np.int32)
    ab = np.zeros(_AB_BINS * _AB_BINS, dtype=np.float32)
    np.add.at(ab, ai * _AB_BINS + bi, 1.0)
    ab /= max(float(ab.sum()), 1e-6)

    li = np.clip((L / 100.0 * _L_BINS), 0, _L_BINS - 1).astype(np.int32)
    lh = np.zeros(_L_BINS, dtype=np.float32)
    np.add.at(lh, li, 1.0)
    lh /= max(float(lh.sum()), 1e-6)

    return np.concatenate([ab * _CHROMA_MIX, lh * (1.0 - _CHROMA_MIX)]).astype(np.float32)


def color_intersection(sig_a: np.ndarray, sig_b: np.ndarray) -> float:
    """Histogram intersection of two color_signature() vectors -> [0, 1]."""
    return float(np.minimum(sig_a, sig_b).sum())


# ── Specialized near-WHITE algorithm ──────────────────────────────────────────
# Among white/near-neutral tiles the global chroma histogram is useless: every
# tile's color mass collapses into the same 1-2 central (a,b) bins, so they all
# look "equally similar". What actually separates white tiles is FINE detail the
# histogram throws away:
#   • undertone        — tiny mean (a,b): cream/ivory (+b) vs cool grey (−b) vs
#                         pink (+a) vs green (−a). Measured at full float
#                         precision, not 10-unit bins.
#   • brightness        — mean L (bright white vs light grey)
#   • veining contrast  — std(L) and dark-pixel fraction (clean slab vs heavily
#                         veined / grouted white).
# white_signature() returns those raw stats; white_distance() compares them with
# weights that make undertone dominate (that's the whole game for whites).

# A tile is "near white" if it is bright AND nearly achromatic.
WHITE_L_MIN   = 78.0   # CIE-Lab L (0..100); white≈90+, light grey≈78-90
WHITE_CHROMA_MAX = 15.0  # sqrt(mean_a^2 + mean_b^2)


def _lab_arrays(image_bytes: bytes):
    """Shared sRGB→true-CIE-Lab. Returns (L, a, b) flat float32 arrays."""
    img = (PILImage.open(io.BytesIO(image_bytes)).convert('RGB')
           .resize((96, 96), PILImage.LANCZOS))
    rgb = np.asarray(img, dtype=np.float32) / 255.0
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    xyz = (lin.reshape(-1, 3) @ _SRGB_TO_XYZ.T) / _D65
    e, k = 0.008856, 903.3
    f = np.where(xyz > e, np.cbrt(xyz), (k * xyz + 16) / 116.0)
    L = 116.0 * f[:, 1] - 16.0
    a = 500.0 * (f[:, 0] - f[:, 1])
    b = 200.0 * (f[:, 1] - f[:, 2])
    return L, a, b


# ── OVERALL-COLOR metric (the one used to re-rank) ────────────────────────────
# "Is this tile the same overall colour as mine?" — compare the tile's dominant
# average colour, not its colour distribution. Robust mean in true CIE-Lab:
# pixels outside the 10th–90th L percentile are dropped first so dark veins /
# grout lines and blown highlights don't drag the average off the real field
# colour. Distance = ΔE (Euclidean in Lab) ≈ perceived overall-colour difference.

def overall_color(image_bytes: bytes) -> np.ndarray:
    """Robust mean tile colour as (L, a, b) in true CIE-Lab."""
    L, a, b = _lab_arrays(image_bytes)
    lo, hi = np.percentile(L, 10), np.percentile(L, 90)
    m = (L >= lo) & (L <= hi)
    if m.sum() < 16:                      # degenerate (flat image) → use all
        m = np.ones_like(L, dtype=bool)
    return np.array([float(L[m].mean()), float(a[m].mean()), float(b[m].mean())],
                    dtype=np.float32)


def overall_color_distance(c1: np.ndarray, c2: np.ndarray) -> float:
    """ΔE (CIE76) between two overall_color() vectors. Lower = more alike."""
    return float(np.linalg.norm(c1 - c2))


def overall_color_sim(c1: np.ndarray, c2: np.ndarray) -> float:
    """ΔE mapped to (0,1]: 0→1.0, ~25→0.37, ~50→0.13. For blending."""
    return float(np.exp(-overall_color_distance(c1, c2) / 25.0))


def white_signature(image_bytes: bytes) -> np.ndarray:
    """Fine near-white descriptor: [mean_a, mean_b, mean_L, std_L, dark_frac]."""
    L, a, b = _lab_arrays(image_bytes)
    mean_L = float(L.mean())
    dark_frac = float((L < (mean_L - 18.0)).mean())   # veining / grout density
    return np.array([float(a.mean()), float(b.mean()),
                     mean_L, float(L.std()), dark_frac], dtype=np.float32)


def is_near_white(sig: np.ndarray) -> bool:
    """True if a white_signature() is bright and nearly achromatic."""
    mean_a, mean_b, mean_L = sig[0], sig[1], sig[2]
    chroma = float(np.hypot(mean_a, mean_b))
    return bool(mean_L >= WHITE_L_MIN and chroma <= WHITE_CHROMA_MAX)


def white_distance(s: np.ndarray, q: np.ndarray) -> float:
    """Perceptual distance between two white_signature()s. Undertone (a,b)
    dominates; brightness next; veining nuance last. Lower = more alike."""
    da = (s[0] - q[0]); db = (s[1] - q[1])          # undertone (Lab units)
    dL = (s[2] - q[2]) / 4.0                          # brightness, de-emphasized
    dS = (s[3] - q[3]) / 6.0                          # veining contrast
    dD = (s[4] - q[4]) * 20.0                         # dark-fraction (0..1 → scale up)
    # undertone weighted ~3x: for whites a 2-unit a/b shift is very visible
    return float(np.sqrt((3.0 * da) ** 2 + (3.0 * db) ** 2
                         + dL ** 2 + dS ** 2 + dD ** 2))



def _load_model():
    global _processor, _model
    if _processor is None:
        print('[TileEngine] Loading DINOv2 model...')
        _processor = AutoImageProcessor.from_pretrained(DINOV2_MODEL)
        _model = AutoModel.from_pretrained(DINOV2_MODEL)
        _model.eval()
        _model.to(_DEVICE)
        print(f'[TileEngine] DINOv2 ready on {_DEVICE}.')


def _pool(last_hidden_state) -> np.ndarray:
    """[ L2(CLS) | L2(mean patch tokens) ] -> (B, 1536) float32.

    CLS = token 0 (global). Patch tokens = 1: (dense texture). Each half is
    L2-normalized before concat so neither dominates by magnitude; cosine on
    the result == 0.5*(cos_global + cos_texture)."""
    cls   = last_hidden_state[:, 0, :]
    patch = last_hidden_state[:, 1:, :].mean(dim=1)
    cls   = torch.nn.functional.normalize(cls,   dim=1)
    patch = torch.nn.functional.normalize(patch, dim=1)
    return torch.cat([cls, patch], dim=1).cpu().float().numpy().astype(np.float32)


def embed_image(image_bytes: bytes) -> np.ndarray:
    """Run one image through DINOv2; return 1536-dim float32 embedding."""
    _load_model()
    pil_img = PILImage.open(io.BytesIO(image_bytes)).convert('RGB')
    inputs = _processor(images=pil_img, return_tensors='pt')
    inputs = {k: v.to(_DEVICE) for k, v in inputs.items()}
    with torch.inference_mode():
        outputs = _model(**inputs)
    return _pool(outputs.last_hidden_state)[0]


def _embed_batch(images_bytes: list[bytes]) -> np.ndarray:
    """Run a batch of images through DINOv2; return (N, 1536) float32 array."""
    _load_model()
    pil_imgs = [PILImage.open(io.BytesIO(b)).convert('RGB') for b in images_bytes]
    inputs = _processor(images=pil_imgs, return_tensors='pt')
    inputs = {k: v.to(_DEVICE) for k, v in inputs.items()}
    with torch.inference_mode():
        outputs = _model(**inputs)
    return _pool(outputs.last_hidden_state)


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
    Load catalog embeddings, tile IDs, and color histograms from disk.
    If only legacy FAISS + tile_ids exist, try one-time migration from DB embeddings.
    Color histograms are optional — if absent, matching falls back to visual-only.
    """
    global _embeddings, _tile_ids, _color_hists

    if os.path.exists(TILE_EMBEDDINGS_PATH) and os.path.exists(TILE_IDS_PATH):
        _embeddings = np.load(TILE_EMBEDDINGS_PATH)
        _tile_ids = np.load(TILE_IDS_PATH)
        if os.path.exists(TILE_COLOR_HISTS_PATH):
            _color_hists = np.load(TILE_COLOR_HISTS_PATH)
            print(f'[TileEngine] Loaded {_embeddings.shape[0]} tiles with color histograms.')
        else:
            _color_hists = None
            print(
                f'[TileEngine] Loaded {_embeddings.shape[0]} tiles (no color index — '
                'run build_tile_index to enable color-weighted matching).'
            )
        return True

    if os.path.exists(TILE_IDS_PATH) and not os.path.exists(TILE_EMBEDDINGS_PATH):
        if _migrate_embeddings_from_db():
            _embeddings = np.load(TILE_EMBEDDINGS_PATH)
            _tile_ids = np.load(TILE_IDS_PATH)
            _color_hists = None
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

    Speed strategy:
      - DINOv2 runs in batches of BUILD_BATCH_SIZE (one forward pass per batch).
      - Color histograms are extracted in parallel via ThreadPoolExecutor (PIL/NumPy
        release the GIL so threads genuinely run concurrently).
      - DB writes (tile.embedding) are batched after each DINOv2 batch.
    """
    from services.models import TileProduct

    _load_model()

    tiles = list(TileProduct.objects.all())
    if not tiles:
        print('[TileEngine] No tiles in DB. Import tiles first.')
        return

    total = len(tiles)
    print(f'[TileEngine] Embedding {total} tiles in batches of {BUILD_BATCH_SIZE}...')

    # ── Pass 1: load all image bytes (fast I/O, skip tiles with missing images) ──
    tile_records = []   # (tile_obj, img_bytes)
    for tile in tiles:
        try:
            with open(tile.image.path, 'rb') as f:
                tile_records.append((tile, f.read()))
        except Exception as e:
            print(f'  SKIP {tile.id} (load): {e}')

    if not tile_records:
        print('[TileEngine] No readable tile images found.')
        return

    # ── Pass 2: batch DINOv2 embeddings ──────────────────────────────────────────
    all_embs   = []
    all_tiles  = []
    done       = 0

    for start in range(0, len(tile_records), BUILD_BATCH_SIZE):
        batch = tile_records[start:start + BUILD_BATCH_SIZE]
        batch_tiles, batch_bytes = zip(*batch)
        try:
            batch_embs = _embed_batch(list(batch_bytes))  # (B, 768)
        except Exception as e:
            print(f'  SKIP batch [{start}–{start+len(batch)-1}]: {e}')
            done += len(batch)
            continue

        for tile, emb in zip(batch_tiles, batch_embs):
            tile.embedding = emb.tobytes()
            all_embs.append(emb)
            all_tiles.append(tile)

        done += len(batch)
        print(f'  [{done}/{total}] batch embedded')

    if not all_embs:
        print('[TileEngine] No embeddings generated.')
        return

    # Bulk-save embeddings to DB in one shot
    from django.db import transaction
    with transaction.atomic():
        for tile in all_tiles:
            tile.save(update_fields=['embedding'])

    # ── Pass 3: color histograms in parallel (CPU-bound PIL/NumPy, GIL released) ─
    print(f'[TileEngine] Extracting color histograms ({_cpu_count} threads)...')
    tile_bytes_map = {t.id: b for t, b in tile_records}
    ordered_bytes  = [tile_bytes_map[t.id] for t in all_tiles]

    with ThreadPoolExecutor(max_workers=_cpu_count) as pool:
        color_hists = list(pool.map(_extract_color_hist, ordered_bytes))

    # ── Assemble and save ─────────────────────────────────────────────────────────
    matrix       = _normalize_l2_rows(np.stack(all_embs).astype(np.float32))
    color_matrix = np.stack(color_hists).astype(np.float32)
    valid_ids    = np.array([t.id for t in all_tiles])

    np.save(TILE_EMBEDDINGS_PATH,  matrix)
    np.save(TILE_IDS_PATH,         valid_ids)
    np.save(TILE_COLOR_HISTS_PATH, color_matrix)

    global _embeddings, _tile_ids, _color_hists
    _embeddings  = matrix
    _tile_ids    = valid_ids
    _color_hists = color_matrix

    if os.path.exists(LEGACY_FAISS_PATH):
        try:
            os.remove(LEGACY_FAISS_PATH)
            print('[TileEngine] Removed legacy tile_faiss.index (unused).')
        except OSError:
            pass

    print(f'[TileEngine] Index built — {matrix.shape[0]} tiles. Saved to disk.')


def rebuild_color_index():
    """
    Recompute ONLY the Lab color descriptors, reusing existing DINOv2 embeddings.

    Use this after changing the color algorithm — it skips the expensive DINOv2
    forward passes entirely and runs in seconds (parallel PIL/NumPy).
    Requires tile_embeddings.npy + tile_ids.npy to already exist.
    """
    from services.models import TileProduct

    if not (os.path.exists(TILE_EMBEDDINGS_PATH) and os.path.exists(TILE_IDS_PATH)):
        print(
            '[TileEngine] No existing embeddings — run full '
            '`python manage.py build_tile_index` first.'
        )
        return

    ids = np.load(TILE_IDS_PATH)
    print(f'[TileEngine] Rebuilding color index for {ids.shape[0]} tiles (no DINOv2)...')

    # Load image bytes in tile_ids order; missing images get a zero descriptor
    desc_len = COLOR_DESC_LEN

    def _hist_for_id(tid):
        try:
            tile = TileProduct.objects.get(id=int(tid))
            with open(tile.image.path, 'rb') as f:
                return _extract_color_hist(f.read())
        except Exception as e:
            print(f'  WARN tile {tid}: {e} — zero descriptor')
            return np.zeros(desc_len, dtype=np.float32)

    with ThreadPoolExecutor(max_workers=_cpu_count) as pool:
        color_hists = list(pool.map(_hist_for_id, ids.tolist()))

    color_matrix = np.stack(color_hists).astype(np.float32)
    np.save(TILE_COLOR_HISTS_PATH, color_matrix)

    global _embeddings, _tile_ids, _color_hists
    _embeddings  = np.load(TILE_EMBEDDINGS_PATH)
    _tile_ids    = ids
    _color_hists = color_matrix

    print(f'[TileEngine] Color index rebuilt — {color_matrix.shape[0]} tiles.')


def search(image_bytes: bytes, k: int = 10):
    """
    Top-k tiles ranked by a blended score: 80% color + 20% visual similarity.

    Color is scored against the ENTIRE catalog (not a visual candidate pool),
    so a same-color tile can win even if its veining pattern is unusual.

      blended = COLOR_WEIGHT * color_sim + VISUAL_WEIGHT * visual_sim

    color_sim = Lab-descriptor histogram intersection in [0, 1]
    visual_sim = DINOv2 cosine similarity, clipped to [0, 1]

    Falls back to visual-only ranking when color histograms are unavailable
    (i.e. build_tile_index has not been re-run since this feature was added).
    """
    global _embeddings, _tile_ids, _color_hists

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
    visual_sims = np.clip(_embeddings @ qn, 0.0, 1.0)  # (N,) in [0, 1]

    # Color similarity over the WHOLE catalog — perceptual Lab-thumbnail distance.
    # distance = Euclidean in (weighted) Lab space; converted to a [0,1] score
    # with exp(-d / median_d). The median scale is robust and adaptive per query,
    # so ranking is scale-free and a same-color tile reliably wins.
    color_ok = (
        _color_hists is not None
        and _color_hists.shape[0] == n
        and _color_hists.shape[1] == COLOR_DESC_LEN
    )
    if color_ok:
        query_desc = _extract_color_hist(image_bytes)                  # (D,)
        dists = np.linalg.norm(_color_hists - query_desc, axis=1)      # (N,)
        scale = float(np.median(dists)) or 1e-6
        color_sims = np.exp(-dists / (scale + 1e-6))                   # (N,) in (0,1]
        blended = COLOR_WEIGHT * color_sims + VISUAL_WEIGHT * visual_sims
    else:
        # Color index missing or stale (old format) — visual-only until rebuilt
        print(
            '[TileEngine] Color index missing/stale — run: '
            'python manage.py build_tile_index --color-only'
        )
        blended = visual_sims

    k_actual = min(k, n)
    if k_actual >= n:
        order = np.argsort(-blended)
    else:
        part = np.argpartition(-blended, k_actual - 1)[:k_actual]
        order = part[np.argsort(-blended[part])]

    from services.models import TileProduct
    results = []
    for pos in order[:k_actual]:
        pos = int(pos)
        tile_id    = int(_tile_ids[pos])
        similarity = round(float(blended[pos]) * 100, 1)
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
