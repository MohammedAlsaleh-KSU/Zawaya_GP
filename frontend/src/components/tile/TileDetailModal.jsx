import { useEffect } from "react";
import Button from "../Button";

/**
 * @param {{ open: boolean, onClose: () => void, row: { rank?: number, similarity?: number, tile: object } | null }} props
 */
function TileDetailModal({ open, onClose, row }) {
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !row?.tile) return null;

  const t = row.tile;
  const sim =
    typeof row.similarity === "number"
      ? `${Math.round(row.similarity)}%`
      : "—";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tile-detail-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Close dialog"
      />
      <div className="relative bg-white rounded-xl shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto border border-gray-200 p-6">
        <div className="flex justify-between items-start gap-4">
          <h2 id="tile-detail-title" className="text-lg font-semibold pr-8">
            {t.name}
          </h2>
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="mt-4 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
          {t.image_url ? (
            <img
              src={t.image_url}
              alt=""
              className="w-full max-h-64 object-contain mx-auto"
            />
          ) : null}
        </div>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Match score</dt>
            <dd className="text-gray-900 font-medium">{sim}</dd>
          </div>
          {row.rank != null ? (
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Rank</dt>
              <dd className="text-gray-900">{row.rank}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Category</dt>
            <dd className="text-gray-900">{t.category || "—"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Color</dt>
            <dd className="text-gray-900">{t.color || "—"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Price</dt>
            <dd className="text-gray-900">
              {t.price != null && t.price !== ""
                ? `${Number(t.price).toLocaleString()} SAR`
                : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Supplier</dt>
            <dd className="text-gray-900 text-right">{t.supplier || "—"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Availability</dt>
            <dd className="text-gray-600 text-right text-xs">
              Contact supplier for stock
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

export default TileDetailModal;
