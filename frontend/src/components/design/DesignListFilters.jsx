import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import Button from "../Button";
import {
  DEFAULT_DESIGN_FILTERS,
  getDesignSortOptions,
  hasActiveDesignFilters,
} from "../../utils/designFilters";

const inputClass =
  "w-full rounded-sm border border-sand-deep/80 bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-heritage/30";

/**
 * @param {{
 *   filters: { sort: string },
 *   onChange: (next: { sort: string }) => void,
 * }} props
 */
function DesignListFilters({ filters, onChange }) {
  const { t, i18n } = useTranslation();
  const sortOptions = useMemo(() => getDesignSortOptions(), [i18n.language]);
  const active = hasActiveDesignFilters(filters);

  return (
    <div className="rounded-sm border border-sand-deep/70 bg-sand/30 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <label className="block flex-1 max-w-xs">
          <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            {t("design.sortBy")}
          </span>
          <select
            className={`mt-1 ${inputClass}`}
            value={filters.sort}
            onChange={(e) => onChange({ sort: e.target.value })}
          >
            {sortOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        {active && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => onChange({ ...DEFAULT_DESIGN_FILTERS })}
          >
            {t("design.resetSort")}
          </Button>
        )}
      </div>
    </div>
  );
}

export default DesignListFilters;
