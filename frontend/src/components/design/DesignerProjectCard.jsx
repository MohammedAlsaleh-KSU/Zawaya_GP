import { useTranslation } from "react-i18next";
import Card from "../Card";
import Button from "../Button";
import StatusBadge from "./StatusBadge";
import ProgressStepper from "./ProgressStepper";
import { REQUEST_STATUSES } from "../../utils/designStatus";
import { useDesignCopy } from "./copy";
import { formatMoney, formatDash } from "../../utils/locale";

/**
 * @param {{
 *   proposal: object,
 *   readOnly?: boolean,
 *   busyKey?: string | null,
 *   onDeliver?: () => void,
 *   onDispute?: () => void,
 * }} props
 */
function DesignerProjectCard({
  proposal: p,
  readOnly = false,
  busyKey = null,
  onDeliver,
  onDispute,
}) {
  const { t } = useTranslation();
  const COPY = useDesignCopy();
  const reqStatus = p.request_status;
  const isRejected = p.status === "rejected";
  const isAccepted = p.status === "accepted";
  const canDeliver =
    !readOnly && isAccepted && reqStatus === REQUEST_STATUSES.IN_PROGRESS;
  const canDispute =
    !readOnly &&
    isAccepted &&
    (reqStatus === REQUEST_STATUSES.IN_PROGRESS ||
      reqStatus === REQUEST_STATUSES.DELIVERED);
  const waitingReview =
    !readOnly && isAccepted && reqStatus === REQUEST_STATUSES.DELIVERED;

  const priceLabel = p.price != null ? formatMoney(p.price) : formatDash();

  return (
    <Card
      className={
        readOnly && isAccepted
          ? "border-emerald-200/80 bg-gradient-to-br from-emerald-50/40 to-parchment"
          : ""
      }
    >
      {readOnly && !isRejected && (
        <p className="mb-4 text-sm font-medium text-emerald-800 bg-emerald-100/60 border border-emerald-200/80 rounded-sm px-3 py-2">
          {COPY.designer.completedBanner}
        </p>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {t("common.requestNumber", { id: p.request })}
          </p>
          {p.request_description && (
            <p className="mt-1 text-sm text-ink leading-relaxed line-clamp-4">
              {p.request_description}
            </p>
          )}
        </div>
        {reqStatus && <StatusBadge status={reqStatus} />}
      </div>

      {reqStatus && !readOnly && !isRejected && (
        <div className="mt-4">
          <ProgressStepper status={reqStatus} />
        </div>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs uppercase tracking-wide text-ink-muted">
            {t("design.project.yourPrice")}
          </dt>
          <dd className="font-semibold text-heritage tabular-nums">{priceLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-ink-muted">
            {t("design.project.timeline")}
          </dt>
          <dd className="font-medium">{p.expected_time || formatDash()}</dd>
        </div>
      </dl>

      {waitingReview && (
        <p className="mt-4 text-sm text-violet-900 bg-violet-50 border border-violet-100 rounded-sm px-3 py-2">
          {COPY.designer.waitingReview}
        </p>
      )}

      {(canDeliver || canDispute) && (
        <div className="mt-5 flex flex-wrap gap-2">
          {canDeliver && (
            <Button type="button" disabled={Boolean(busyKey)} onClick={onDeliver}>
              {busyKey === `deliver-${p.request}`
                ? t("common.sending")
                : t("design.markDelivered")}
            </Button>
          )}
          {canDispute && (
            <Button
              type="button"
              variant="secondary"
              disabled={Boolean(busyKey)}
              onClick={onDispute}
            >
              {busyKey === `dispute-${p.request}`
                ? t("common.submitting")
                : t("design.raiseDispute")}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

export default DesignerProjectCard;
