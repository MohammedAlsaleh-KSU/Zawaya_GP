import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { formatMoney, formatDash } from "../../utils/locale";
import Button from "../Button";

/**
 * @param {{ open: boolean, onClose: () => void, row: { rank?: number, similarity?: number, tile: object } | null }} props
 */
function TileDetailModal({ open, onClose, row }) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !row?.tile) return null;

  const tile = row.tile;
  const sim =
    typeof row.similarity === "number"
      ? `${Math.round(row.similarity)}%`
      : formatDash();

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
        aria-label={t("tile.closeDialog")}
      />
      <div className="relative bg-white rounded-xl shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto border border-gray-200 p-6">
        <div className="flex justify-between items-start gap-4">
          <h2 id="tile-detail-title" className="text-lg font-semibold pe-8">
            {tile.name}
          </h2>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t("common.close")}
          </Button>
        </div>

        <div className="mt-4 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
          {tile.image_url ? (
            <img
              src={tile.image_url}
              alt=""
              className="w-full max-h-64 object-contain mx-auto"
            />
          ) : null}
        </div>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">{t("tile.matchScore")}</dt>
            <dd className="text-gray-900 font-medium">{sim}</dd>
          </div>
          {row.rank != null ? (
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">{t("tile.rankLabel")}</dt>
              <dd className="text-gray-900">{row.rank}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">{t("tile.category")}</dt>
            <dd className="text-gray-900">{tile.category || formatDash()}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">{t("tile.color")}</dt>
            <dd className="text-gray-900">{tile.color || formatDash()}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">{t("tile.price")}</dt>
            <dd className="text-gray-900">
              {tile.price != null && tile.price !== ""
                ? formatMoney(tile.price)
                : formatDash()}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">{t("tile.supplier")}</dt>
            <dd className="text-gray-900 text-end">{tile.supplier || formatDash()}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

export default TileDetailModal;
