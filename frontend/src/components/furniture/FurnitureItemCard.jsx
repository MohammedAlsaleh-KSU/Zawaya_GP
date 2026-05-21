import { useTranslation } from "react-i18next";
import { formatMoney, formatDash } from "../../utils/locale";

/**
 * @param {{ item: { id: number, name: string, category?: string, price?: number|null, image_url?: string|null }, onSelect: () => void }} props
 */
function FurnitureItemCard({ item, onSelect }) {
  const { t } = useTranslation();
  const priceLabel =
    item.price != null && item.price !== ""
      ? formatMoney(item.price)
      : formatDash();

  return (
    <button
      type="button"
      onClick={onSelect}
      className="w-full text-left bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:border-gray-400 hover:shadow transition-all focus:outline-none focus:ring-2 focus:ring-black/20"
    >
      <div className="aspect-square bg-gray-100 flex items-center justify-center">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <span className="text-gray-400 text-sm">{t("design.noImage")}</span>
        )}
      </div>
      <div className="p-3">
        <p className="font-medium text-gray-900 line-clamp-2 text-sm">
          {item.name}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">{item.category || formatDash()}</p>
        <p className="text-sm text-gray-700 mt-1">{priceLabel}</p>
      </div>
    </button>
  );
}

export default FurnitureItemCard;
