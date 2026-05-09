import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import {
  createVendorFurniture,
  createVendorTile,
  deleteVendorFurniture,
  deleteVendorTile,
  getVendorCatalogMeta,
  listVendorFurniture,
  listVendorTiles,
  updateVendorFurniture,
  updateVendorTile,
} from "../api/vendorCatalog";
import { useNotification } from "../context/NotificationContext";
import { getApiErrorMessage } from "../utils/apiErrors";

function VendorDashboard() {
  const { success, error: notifyError } = useNotification();
  const [tab, setTab] = useState(/** @type {'tiles'|'furniture'} */ ("tiles"));
  const [tiles, setTiles] = useState([]);
  const [furniture, setFurniture] = useState([]);
  const [meta, setMeta] = useState({ themes: [], room_types: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [tileModal, setTileModal] = useState(
    /** @type {null | { id?: number, name: string, supplier: string, category: string, color: string, price: string, image?: File|null }} */ (
      null
    )
  );
  const [furnitureModal, setFurnitureModal] = useState(
    /** @type {null | { id?: number, name: string, category: string, price: string, themeIds: number[], roomTypeIds: number[], image?: File|null }} */ (
      null
    )
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, fRes, mRes] = await Promise.all([
        listVendorTiles(),
        listVendorFurniture(),
        getVendorCatalogMeta(),
      ]);
      setTiles(Array.isArray(tRes.data) ? tRes.data : tRes.data?.results ?? []);
      setFurniture(
        Array.isArray(fRes.data) ? fRes.data : fRes.data?.results ?? []
      );
      setMeta({
        themes: mRes.data?.themes ?? [],
        room_types: mRes.data?.room_types ?? [],
      });
    } catch (err) {
      notifyError(getApiErrorMessage(err, "Could not load catalog."));
    } finally {
      setLoading(false);
    }
  }, [notifyError]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openNewTile() {
    setTileModal({
      name: "",
      supplier: "",
      category: "",
      color: "",
      price: "",
      image: null,
    });
  }

  function openEditTile(row) {
    setTileModal({
      id: row.id,
      name: row.name ?? "",
      supplier: row.supplier ?? "",
      category: row.category ?? "",
      color: row.color ?? "",
      price: row.price != null ? String(row.price) : "",
      image: null,
    });
  }

  async function submitTile(e) {
    e.preventDefault();
    if (!tileModal) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", tileModal.name.trim());
      fd.append("supplier", tileModal.supplier.trim());
      fd.append("category", tileModal.category.trim());
      fd.append("color", tileModal.color.trim());
      if (tileModal.price.trim()) {
        fd.append("price", tileModal.price.trim());
      }
      if (tileModal.image) {
        fd.append("image", tileModal.image);
      }
      if (tileModal.id) {
        await updateVendorTile(tileModal.id, fd);
        success("Tile updated. Search index was refreshed — first request may take a moment.");
      } else {
        if (!tileModal.image) {
          notifyError("Choose an image for the new tile.");
          setSaving(false);
          return;
        }
        await createVendorTile(fd);
        success("Tile added. Search index rebuilt.");
      }
      setTileModal(null);
      await loadAll();
    } catch (err) {
      notifyError(getApiErrorMessage(err, "Could not save tile."));
    } finally {
      setSaving(false);
    }
  }

  async function removeTile(id) {
    if (!window.confirm("Delete this tile from your catalog?")) return;
    try {
      await deleteVendorTile(id);
      success("Tile removed. Index updated.");
      await loadAll();
    } catch (err) {
      notifyError(getApiErrorMessage(err, "Could not delete tile."));
    }
  }

  function openNewFurniture() {
    const themeIds = meta.themes.length
      ? [meta.themes[0].id]
      : [];
    const roomIds = meta.room_types.length
      ? [meta.room_types[0].id]
      : [];
    setFurnitureModal({
      name: "",
      category: "",
      price: "",
      themeIds,
      roomTypeIds: roomIds,
      image: null,
    });
  }

  function openEditFurniture(row) {
    setFurnitureModal({
      id: row.id,
      name: row.name ?? "",
      category: row.category ?? "",
      price: row.price != null ? String(row.price) : "",
      themeIds: (row.themes ?? []).map((t) => t.id),
      roomTypeIds: (row.room_types ?? []).map((r) => r.id),
      image: null,
    });
  }

  async function submitFurniture(e) {
    e.preventDefault();
    if (!furnitureModal) return;
    if (
      !furnitureModal.themeIds.length ||
      !furnitureModal.roomTypeIds.length
    ) {
      notifyError("Select at least one theme and one room type.");
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", furnitureModal.name.trim());
      fd.append("category", furnitureModal.category.trim());
      if (furnitureModal.price.trim()) {
        fd.append("price", furnitureModal.price.trim());
      }
      fd.append("theme_ids", furnitureModal.themeIds.join(","));
      fd.append("room_type_ids", furnitureModal.roomTypeIds.join(","));
      if (furnitureModal.image) {
        fd.append("image", furnitureModal.image);
      }
      if (furnitureModal.id) {
        await updateVendorFurniture(furnitureModal.id, fd);
        success("Furniture updated.");
      } else {
        if (!furnitureModal.image) {
          notifyError("Choose an image for the new item.");
          setSaving(false);
          return;
        }
        await createVendorFurniture(fd);
        success("Furniture added.");
      }
      setFurnitureModal(null);
      await loadAll();
    } catch (err) {
      notifyError(getApiErrorMessage(err, "Could not save furniture."));
    } finally {
      setSaving(false);
    }
  }

  async function removeFurniture(id) {
    if (!window.confirm("Delete this furniture item?")) return;
    try {
      await deleteVendorFurniture(id);
      success("Item removed.");
      await loadAll();
    } catch (err) {
      notifyError(getApiErrorMessage(err, "Could not delete item."));
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-heritage tracking-tight">
            Supplier dashboard
          </h1>
          <p className="mt-2 text-sm text-ink-muted max-w-2xl leading-relaxed">
            Manage your tiles and furniture listings. Only products you own appear
            here. After adding or changing tile images, the similarity index
            rebuilds automatically (it may take a short while).
          </p>
        </div>
        <Link
          to="/profile"
          className="text-sm font-semibold text-accent-dim underline underline-offset-4 decoration-accent/40 hover:text-heritage shrink-0"
        >
          Company profile →
        </Link>
      </div>

      <div className="flex gap-2 border-b border-sand-deep pb-2">
        <button
          type="button"
          onClick={() => setTab("tiles")}
          className={`px-4 py-2 text-sm font-semibold rounded-sm transition-colors ${
            tab === "tiles"
              ? "bg-heritage text-parchment"
              : "text-ink-muted hover:bg-sand-deep/50"
          }`}
        >
          Tiles ({tiles.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("furniture")}
          className={`px-4 py-2 text-sm font-semibold rounded-sm transition-colors ${
            tab === "furniture"
              ? "bg-heritage text-parchment"
              : "text-ink-muted hover:bg-sand-deep/50"
          }`}
        >
          Furniture ({furniture.length})
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-ink-muted">Loading your catalog…</p>
      ) : tab === "tiles" ? (
        <div className="space-y-4">
          <Button type="button" onClick={openNewTile}>
            Add tile
          </Button>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tiles.map((t) => (
              <li key={t.id}>
                <Card className="h-full flex flex-col">
                  {t.image_url ? (
                    <img
                      src={t.image_url}
                      alt=""
                      className="w-full h-36 object-cover rounded-sm mb-3"
                    />
                  ) : null}
                  <p className="font-semibold text-heritage text-sm line-clamp-2">
                    {t.name}
                  </p>
                  <p className="text-xs text-ink-muted mt-1">
                    {t.category} · {t.color}
                  </p>
                  <p className="text-sm text-ink mt-1">
                    {t.price != null ? `${t.price} SAR` : "—"}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button type="button" variant="secondary" onClick={() => openEditTile(t)}>
                      Edit
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => removeTile(t.id)}>
                      Remove
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          {tiles.length === 0 ? (
            <p className="text-sm text-ink-muted">No tiles yet. Add your first listing.</p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          <Button type="button" onClick={openNewFurniture}>
            Add furniture
          </Button>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {furniture.map((item) => (
              <li key={item.id}>
                <Card className="h-full flex flex-col">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt=""
                      className="w-full h-36 object-cover rounded-sm mb-3"
                    />
                  ) : null}
                  <p className="font-semibold text-heritage text-sm line-clamp-2">
                    {item.name}
                  </p>
                  <p className="text-xs text-ink-muted mt-1">{item.category}</p>
                  <p className="text-sm text-ink mt-1">
                    {item.price != null ? `${item.price} SAR` : "—"}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => openEditFurniture(item)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => removeFurniture(item.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          {furniture.length === 0 ? (
            <p className="text-sm text-ink-muted">
              No furniture yet. Add your first listing.
            </p>
          ) : null}
        </div>
      )}

      {tileModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tile-modal-title"
          onClick={() => setTileModal(null)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <Card className="w-full">
            <h2 id="tile-modal-title" className="font-display text-lg font-semibold text-heritage">
              {tileModal.id ? "Edit tile" : "New tile"}
            </h2>
            <form onSubmit={submitTile} className="mt-4 space-y-3">
              <Input
                label="Name"
                value={tileModal.name}
                onChange={(e) =>
                  setTileModal((m) => ({ ...m, name: e.target.value }))
                }
              />
              <Input
                label="Supplier label"
                value={tileModal.supplier}
                onChange={(e) =>
                  setTileModal((m) => ({ ...m, supplier: e.target.value }))
                }
                placeholder="Shown in search results"
              />
              <Input
                label="Category"
                value={tileModal.category}
                onChange={(e) =>
                  setTileModal((m) => ({ ...m, category: e.target.value }))
                }
              />
              <Input
                label="Color"
                value={tileModal.color}
                onChange={(e) =>
                  setTileModal((m) => ({ ...m, color: e.target.value }))
                }
              />
              <Input
                label="Price (SAR)"
                value={tileModal.price}
                onChange={(e) =>
                  setTileModal((m) => ({ ...m, price: e.target.value }))
                }
                placeholder="Optional"
              />
              <div className="space-y-1">
                <label className="block text-sm font-medium text-ink-muted">
                  Image {tileModal.id ? "(optional — replace)" : ""}
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="block w-full text-sm text-ink-muted file:mr-3 file:rounded-sm file:border file:border-sand-deep file:bg-parchment file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink"
                  onChange={(e) =>
                    setTileModal((m) => ({
                      ...m,
                      image: e.target.files?.[0] ?? null,
                    }))
                  }
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={() => setTileModal(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
            </Card>
          </div>
        </div>
      ) : null}

      {furnitureModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          onClick={() => setFurnitureModal(null)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <Card className="w-full">
            <h2 className="font-display text-lg font-semibold text-heritage">
              {furnitureModal.id ? "Edit furniture" : "New furniture"}
            </h2>
            <form onSubmit={submitFurniture} className="mt-4 space-y-3">
              <Input
                label="Name"
                value={furnitureModal.name}
                onChange={(e) =>
                  setFurnitureModal((m) => ({ ...m, name: e.target.value }))
                }
              />
              <Input
                label="Category"
                value={furnitureModal.category}
                onChange={(e) =>
                  setFurnitureModal((m) => ({ ...m, category: e.target.value }))
                }
                placeholder="e.g. Sofas & armchairs"
              />
              <Input
                label="Price (SAR)"
                value={furnitureModal.price}
                onChange={(e) =>
                  setFurnitureModal((m) => ({ ...m, price: e.target.value }))
                }
              />
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-ink-muted">Themes</legend>
                <div className="flex flex-wrap gap-2">
                  {meta.themes.map((t) => (
                    <label key={t.id} className="flex items-center gap-1 text-sm">
                      <input
                        type="checkbox"
                        checked={furnitureModal.themeIds.includes(t.id)}
                        onChange={() =>
                          setFurnitureModal((prev) => {
                            const arr = [...prev.themeIds];
                            const i = arr.indexOf(t.id);
                            if (i >= 0) arr.splice(i, 1);
                            else arr.push(t.id);
                            return { ...prev, themeIds: arr };
                          })
                        }
                      />
                      {t.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-ink-muted">Room types</legend>
                <div className="flex flex-wrap gap-2">
                  {meta.room_types.map((r) => (
                    <label key={r.id} className="flex items-center gap-1 text-sm">
                      <input
                        type="checkbox"
                        checked={furnitureModal.roomTypeIds.includes(r.id)}
                        onChange={() =>
                          setFurnitureModal((prev) => {
                            const arr = [...prev.roomTypeIds];
                            const i = arr.indexOf(r.id);
                            if (i >= 0) arr.splice(i, 1);
                            else arr.push(r.id);
                            return { ...prev, roomTypeIds: arr };
                          })
                        }
                      />
                      {r.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-ink-muted">
                  Image {furnitureModal.id ? "(optional)" : ""}
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="block w-full text-sm text-ink-muted file:mr-3 file:rounded-sm file:border file:border-sand-deep file:bg-parchment file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink"
                  onChange={(e) =>
                    setFurnitureModal((m) => ({
                      ...m,
                      image: e.target.files?.[0] ?? null,
                    }))
                  }
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={() => setFurnitureModal(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default VendorDashboard;
