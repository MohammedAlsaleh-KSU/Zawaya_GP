import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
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
import { formatMoney, formatDash } from "../utils/locale";

function VendorDashboard() {
  const { t } = useTranslation();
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
      notifyError(getApiErrorMessage(err, t("vendor.loadFailed")));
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
        success(t("vendor.tileUpdated"));
      } else {
        if (!tileModal.image) {
          notifyError(t("vendor.chooseTileImage"));
          setSaving(false);
          return;
        }
        await createVendorTile(fd);
        success(t("vendor.tileAdded"));
      }
      setTileModal(null);
      await loadAll();
    } catch (err) {
      notifyError(getApiErrorMessage(err, t("vendor.saveTileFailed")));
    } finally {
      setSaving(false);
    }
  }

  async function removeTile(id) {
    if (!window.confirm(t("vendor.deleteTileConfirm"))) return;
    try {
      await deleteVendorTile(id);
      success(t("vendor.tileRemoved"));
      await loadAll();
    } catch (err) {
      notifyError(getApiErrorMessage(err, t("vendor.deleteTileFailed")));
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
      notifyError(t("vendor.selectThemeRoom"));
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
        success(t("vendor.furnitureUpdated"));
      } else {
        if (!furnitureModal.image) {
          notifyError(t("vendor.chooseFurnitureImage"));
          setSaving(false);
          return;
        }
        await createVendorFurniture(fd);
        success(t("vendor.furnitureAdded"));
      }
      setFurnitureModal(null);
      await loadAll();
    } catch (err) {
      notifyError(getApiErrorMessage(err, t("vendor.saveFurnitureFailed")));
    } finally {
      setSaving(false);
    }
  }

  async function removeFurniture(id) {
    if (!window.confirm(t("vendor.deleteFurnitureConfirm"))) return;
    try {
      await deleteVendorFurniture(id);
      success(t("vendor.itemRemoved"));
      await loadAll();
    } catch (err) {
      notifyError(getApiErrorMessage(err, t("vendor.deleteFurnitureFailed")));
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-heritage tracking-tight">
            {t("vendor.title")}
          </h1>
          <p className="mt-2 text-sm text-ink-muted max-w-2xl leading-relaxed">
            {t("vendor.subtitle")}
          </p>
        </div>
        <Link
          to="/profile"
          className="text-sm font-semibold text-accent-dim underline underline-offset-4 decoration-accent/40 hover:text-heritage shrink-0"
        >
          {t("vendor.profileLink")}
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
          {t("vendor.tiles")} ({tiles.length})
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
          {t("vendor.furniture")} ({furniture.length})
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-ink-muted">{t("vendor.loading")}</p>
      ) : tab === "tiles" ? (
        <div className="space-y-4">
          <Button type="button" onClick={openNewTile}>
            {t("vendor.addTile")}
          </Button>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tiles.map((tile) => (
              <li key={tile.id}>
                <Card className="h-full flex flex-col">
                  {tile.image_url ? (
                    <img
                      src={tile.image_url}
                      alt=""
                      className="w-full h-36 object-cover rounded-sm mb-3"
                    />
                  ) : null}
                  <p className="font-semibold text-heritage text-sm line-clamp-2">
                    {tile.name}
                  </p>
                  <p className="text-xs text-ink-muted mt-1">
                    {tile.category} · {tile.color}
                  </p>
                  <p className="text-sm text-ink mt-1">
                    {tile.price != null ? formatMoney(tile.price) : formatDash()}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button type="button" variant="secondary" onClick={() => openEditTile(tile)}>
                      {t("common.edit")}
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => removeTile(tile.id)}>
                      {t("common.delete")}
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          {tiles.length === 0 ? (
            <p className="text-sm text-ink-muted">{t("vendor.noTiles")}</p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          <Button type="button" onClick={openNewFurniture}>
            {t("vendor.addFurniture")}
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
                    {item.price != null ? formatMoney(item.price) : formatDash()}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => openEditFurniture(item)}
                    >
                      {t("common.edit")}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => removeFurniture(item.id)}
                    >
                      {t("common.delete")}
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          {furniture.length === 0 ? (
            <p className="text-sm text-ink-muted">
              {t("vendor.noFurniture")}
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
              {tileModal.id ? t("vendor.editTile") : t("vendor.newTile")}
            </h2>
            <form onSubmit={submitTile} className="mt-4 space-y-3">
              <Input
                label={t("vendor.name")}
                value={tileModal.name}
                onChange={(e) =>
                  setTileModal((m) => ({ ...m, name: e.target.value }))
                }
              />
              <Input
                label={t("vendor.supplier")}
                value={tileModal.supplier}
                onChange={(e) =>
                  setTileModal((m) => ({ ...m, supplier: e.target.value }))
                }
                placeholder={t("vendorLabels.shownInSearch")}
              />
              <Input
                label={t("vendor.category")}
                value={tileModal.category}
                onChange={(e) =>
                  setTileModal((m) => ({ ...m, category: e.target.value }))
                }
              />
              <Input
                label={t("vendor.color")}
                value={tileModal.color}
                onChange={(e) =>
                  setTileModal((m) => ({ ...m, color: e.target.value }))
                }
              />
              <Input
                label={t("vendor.price")}
                value={tileModal.price}
                onChange={(e) =>
                  setTileModal((m) => ({ ...m, price: e.target.value }))
                }
                placeholder={t("vendorLabels.optional")}
              />
              <div className="space-y-1">
                <label className="block text-sm font-medium text-ink-muted">
                  {t("vendor.image")}{" "}
                  {tileModal.id ? t("vendor.imageReplace") : ""}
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
                  {saving ? t("vendor.saving") : t("vendor.save")}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={() => setTileModal(null)}
                >
                  {t("common.cancel")}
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
              {furnitureModal.id ? t("vendor.editFurniture") : t("vendor.newFurniture")}
            </h2>
            <form onSubmit={submitFurniture} className="mt-4 space-y-3">
              <Input
                label={t("vendor.name")}
                value={furnitureModal.name}
                onChange={(e) =>
                  setFurnitureModal((m) => ({ ...m, name: e.target.value }))
                }
              />
              <Input
                label={t("vendor.category")}
                value={furnitureModal.category}
                onChange={(e) =>
                  setFurnitureModal((m) => ({ ...m, category: e.target.value }))
                }
                placeholder={t("vendor.categoryPlaceholder")}
              />
              <Input
                label={t("vendor.price")}
                value={furnitureModal.price}
                onChange={(e) =>
                  setFurnitureModal((m) => ({ ...m, price: e.target.value }))
                }
              />
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-ink-muted">{t("vendor.themes")}</legend>
                <div className="flex flex-wrap gap-2">
                  {meta.themes.map((themeRow) => (
                    <label key={themeRow.id} className="flex items-center gap-1 text-sm">
                      <input
                        type="checkbox"
                        checked={furnitureModal.themeIds.includes(themeRow.id)}
                        onChange={() =>
                          setFurnitureModal((prev) => {
                            const arr = [...prev.themeIds];
                            const i = arr.indexOf(themeRow.id);
                            if (i >= 0) arr.splice(i, 1);
                            else arr.push(themeRow.id);
                            return { ...prev, themeIds: arr };
                          })
                        }
                      />
                      {themeRow.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-ink-muted">{t("vendor.roomTypes")}</legend>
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
                  {t("vendor.image")}{" "}
                  {furnitureModal.id ? t("vendor.imageOptional") : ""}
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
                  {saving ? t("vendor.saving") : t("vendor.save")}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={() => setFurnitureModal(null)}
                >
                  {t("common.cancel")}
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
