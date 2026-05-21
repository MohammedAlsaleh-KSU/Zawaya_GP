import { useTranslation } from "react-i18next";
import Card from "../Card";
import Button from "../Button";
import StatusBadge from "./StatusBadge";
import { REQUEST_STATUSES } from "../../utils/designStatus";
import { formatMoney, formatDate, formatDash } from "../../utils/locale";

/**
 * @param {{
 *   request: object,
 *   imageUrl?: string | null,
 *   hasPendingOffer?: boolean,
 *   onSubmitOffer: () => void,
 * }} props
 */
function OpenRequestCard({ request: req, imageUrl, hasPendingOffer, onSubmitOffer }) {
  const { t } = useTranslation();
  const budgetLabel =
    req.budget != null ? formatMoney(req.budget) : formatDash();
  const postedDate = req.created_at ? formatDate(req.created_at) : null;

  return (
    <Card className="flex flex-col h-full transition-shadow hover:shadow-md">
      {imageUrl ? (
        <div className="-mx-2 -mt-2 mb-4 rounded-sm overflow-hidden border border-sand-deep/50 bg-sand/50">
          <img src={imageUrl} alt="" className="w-full h-44 object-cover" />
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {t("common.requestNumber", { id: req.id })}
        </p>
        <StatusBadge status={REQUEST_STATUSES.OPEN} />
      </div>
      <p className="mt-3 text-sm text-ink leading-relaxed flex-1 whitespace-pre-wrap">
        {req.description}
      </p>
      <p className="mt-4 text-sm">
        <span className="text-ink-muted">{t("design.budget")} </span>
        <span className="font-semibold text-heritage tabular-nums">{budgetLabel}</span>
      </p>
      {postedDate && (
        <p className="mt-1 text-xs text-ink-muted">
          {t("common.postedOn", { date: postedDate })}
        </p>
      )}
      <div className="mt-5">
        <Button type="button" onClick={onSubmitOffer} disabled={hasPendingOffer}>
          {hasPendingOffer
            ? t("design.openRequest.pendingOffer")
            : t("design.openRequest.submitOffer")}
        </Button>
      </div>
    </Card>
  );
}

export default OpenRequestCard;
