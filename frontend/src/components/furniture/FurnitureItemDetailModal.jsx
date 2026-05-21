import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import Button from "../Button";
import { formatMoney, formatDash } from "../../utils/locale";

/**
 * @param {{ open: boolean, onClose: () => void, item: object | null }} props
 */
function FurnitureItemDetailModal({ open, onClose, item }) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !item) return null;

  const priceLabel =
    item.price != null && item.price !== ""
      ? formatMoney(item.price)
      : formatDash();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="furniture-detail-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label={t("tile.closeDialog")}
      />
      <div className="relative bg-white rounded-xl shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto border border-gray-200 p-6">
        <div className="flex justify-between items-start gap-4">
          <h2
            id="furniture-detail-title"
            className="text-lg font-semibold pr-8"
          >
            {item.name}
          </h2>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t("common.close")}
          </Button>
        </div>

        <div className="mt-4 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
          {item.image_url ? (
            <img
              src={item.image_url}
              alt=""
              className="w-full max-h-64 object-contain mx-auto"
            />
          ) : null}
        </div>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">{t("vendor.category")}</dt>
            <dd className="text-gray-900">{item.category || formatDash()}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">{t("design.proposal.price")}</dt>
            <dd className="text-gray-900 font-medium">{priceLabel}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

export default FurnitureItemDetailModal;
