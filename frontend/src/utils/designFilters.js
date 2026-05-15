export const DESIGN_SORT_OPTIONS = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "price_high", label: "Price: high to low" },
  { id: "price_low", label: "Price: low to high" },
];

export const DEFAULT_DESIGN_FILTERS = {
  sort: "newest",
};

export function toAmount(value) {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * @param {Array} items
 * @param {{ sort: string }} filters
 * @param {(item: unknown) => number | null} getAmount
 * @param {(item: unknown) => string | null | undefined} [getCreatedAt]
 */
export function applyDesignFilters(items, filters, getAmount, getCreatedAt) {
  const list = Array.isArray(items) ? [...items] : [];
  const sort = filters.sort || "newest";

  list.sort((a, b) => {
    const priceA = getAmount(a) ?? -1;
    const priceB = getAmount(b) ?? -1;
    const dateA = getCreatedAt ? Date.parse(getCreatedAt(a) || "") || 0 : 0;
    const dateB = getCreatedAt ? Date.parse(getCreatedAt(b) || "") || 0 : 0;
    const idA = a?.id ?? 0;
    const idB = b?.id ?? 0;

    switch (sort) {
      case "price_high":
        return priceB - priceA || idB - idA;
      case "price_low":
        return priceA - priceB || idA - idB;
      case "oldest":
        return dateA - dateB || idA - idB;
      case "newest":
      default:
        return dateB - dateA || idB - idA;
    }
  });

  return list;
}

export function hasActiveDesignFilters(filters) {
  return Boolean(filters.sort && filters.sort !== DEFAULT_DESIGN_FILTERS.sort);
}
