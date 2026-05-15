import Card from "../Card";
import Button from "../Button";
import StatusBadge from "./StatusBadge";
import ProgressStepper from "./ProgressStepper";
import { REQUEST_STATUSES } from "../../utils/designStatus";
import { COPY } from "./copy";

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
            Request #{p.request}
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
          <dt className="text-xs uppercase tracking-wide text-ink-muted">Your price</dt>
          <dd className="font-semibold text-heritage tabular-nums">
            {p.price != null ? `${Number(p.price).toLocaleString()} SAR` : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-ink-muted">Timeline</dt>
          <dd className="font-medium">{p.expected_time || "—"}</dd>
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
              {busyKey === `deliver-${p.request}` ? "Sending…" : "Mark as delivered"}
            </Button>
          )}
          {canDispute && (
            <Button
              type="button"
              variant="secondary"
              disabled={Boolean(busyKey)}
              onClick={onDispute}
            >
              {busyKey === `dispute-${p.request}` ? "Submitting…" : "Raise dispute"}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

export default DesignerProjectCard;
