import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Card from "../Card";
import Button from "../Button";
import StatusBadge from "./StatusBadge";
import ProgressStepper from "./ProgressStepper";
import ProposalCard from "./ProposalCard";
import DesignListFilters from "./DesignListFilters";
import {
  REQUEST_STATUSES,
  findAcceptedProposal,
  getCustomerVisibleProposals,
} from "../../utils/designStatus";
import {
  applyDesignFilters,
  DEFAULT_DESIGN_FILTERS,
  toAmount,
} from "../../utils/designFilters";
import { useDesignCopy } from "./copy";
import { formatMoney, formatDate, formatDash } from "../../utils/locale";

/**
 * @param {{
 *   request: object,
 *   imageUrl?: string | null,
 *   expanded: boolean,
 *   onToggleExpand: () => void,
 *   isCompletedView?: boolean,
 *   busyKey?: string | null,
 *   onAccept?: (proposalId: number) => void,
 *   onApprove?: () => void,
 *   onReject?: () => void,
 *   onDispute?: () => void,
 * }} props
 */
function CustomerRequestCard({
  request: req,
  imageUrl,
  expanded,
  onToggleExpand,
  isCompletedView = false,
  busyKey = null,
  onAccept,
  onApprove,
  onReject,
  onDispute,
}) {
  const { t } = useTranslation();
  const COPY = useDesignCopy();
  const budgetLabel =
    req.budget != null ? formatMoney(req.budget) : formatDash();
  const postedDate = req.created_at ? formatDate(req.created_at) : null;
  const proposals = Array.isArray(req.proposals) ? req.proposals : [];
  const visibleProposals = useMemo(
    () => getCustomerVisibleProposals(proposals),
    [proposals],
  );
  const [offerFilters, setOfferFilters] = useState(DEFAULT_DESIGN_FILTERS);

  useEffect(() => {
    if (!expanded) setOfferFilters(DEFAULT_DESIGN_FILTERS);
  }, [expanded]);

  const filteredProposals = useMemo(
    () =>
      applyDesignFilters(visibleProposals, offerFilters, (p) => toAmount(p.price)),
    [visibleProposals, offerFilters],
  );

  const accepted = findAcceptedProposal(proposals);
  const status = req.status;
  const designerChosen = status !== REQUEST_STATUSES.OPEN && Boolean(accepted);
  const canDispute =
    !isCompletedView &&
    (status === REQUEST_STATUSES.IN_PROGRESS ||
      status === REQUEST_STATUSES.DELIVERED);
  const canReview = !isCompletedView && status === REQUEST_STATUSES.DELIVERED;

  return (
    <Card
      className={
        isCompletedView
          ? "border-emerald-200/80 bg-gradient-to-br from-emerald-50/50 to-parchment"
          : ""
      }
    >
      {isCompletedView && (
        <p className="mb-4 text-sm font-medium text-emerald-800 bg-emerald-100/60 border border-emerald-200/80 rounded-sm px-3 py-2">
          {COPY.customer.completedBanner}
        </p>
      )}

      <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="h-36 w-full lg:w-40 lg:h-40 rounded-sm object-cover border border-sand-deep/60 shrink-0"
          />
        ) : null}
        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-ink-muted">
                {t("common.projectNumber", { id: req.id })}
              </p>
              <p className="mt-1 font-display text-lg text-heritage leading-snug">
                {req.description}
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                {t("design.budget")}{" "}
                <span className="font-semibold text-heritage tabular-nums">
                  {budgetLabel}
                </span>
                {postedDate && (
                  <>
                    {" · "}
                    {t("common.postedOn", { date: postedDate })}
                  </>
                )}
              </p>
            </div>
            <StatusBadge status={status} />
          </div>

          <ProgressStepper status={status} />

          {accepted && status !== REQUEST_STATUSES.OPEN && (
            <p className="text-sm text-ink-muted">
              {t("design.yourDesigner")}{" "}
              <span className="font-semibold text-heritage">
                {accepted.designer_username
                  ? t("common.designerUsername", {
                      username: accepted.designer_username,
                    })
                  : t("common.designerNumber", {
                      id: accepted.designer_id ?? formatDash(),
                    })}
              </span>
            </p>
          )}

          {status === REQUEST_STATUSES.DISPUTED && req.dispute_message && (
            <div className="text-sm text-red-900 bg-red-50 border border-red-100 rounded-sm px-3 py-2 space-y-1">
              <p className="font-medium">{COPY.customer.disputedBanner}</p>
              <p className="text-red-800/90 whitespace-pre-wrap">{req.dispute_message}</p>
            </div>
          )}

          {canReview && (
            <p className="text-sm text-violet-900 bg-violet-50 border border-violet-100 rounded-sm px-3 py-2">
              {COPY.customer.deliveredBanner}
            </p>
          )}

          {(canReview || canDispute) && (
            <div className="flex flex-wrap gap-2">
              {canReview && (
                <>
                  <Button
                    type="button"
                    disabled={Boolean(busyKey)}
                    onClick={onApprove}
                  >
                    {busyKey?.startsWith("approve")
                      ? t("common.approving")
                      : t("design.approveDesign")}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={Boolean(busyKey)}
                    onClick={onReject}
                  >
                    {busyKey?.startsWith("reject")
                      ? t("common.sending")
                      : t("design.requestRevision")}
                  </Button>
                </>
              )}
              {canDispute && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={Boolean(busyKey)}
                  onClick={onDispute}
                >
                  {busyKey?.startsWith("dispute")
                    ? t("common.submitting")
                    : t("design.raiseDispute")}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-sand-deep/50">
        <Button type="button" variant="secondary" onClick={onToggleExpand}>
          {expanded
            ? designerChosen
              ? t("design.hideDetails")
              : t("design.hideOffers")
            : isCompletedView
              ? t("design.viewProjectSummary")
              : designerChosen
                ? t("design.viewDesignerOffer")
                : t("design.compareOffers", { count: visibleProposals.length })}
        </Button>
      </div>

      {expanded && (
        <div className="mt-6 space-y-4">
          {visibleProposals.length === 0 ? (
            <p className="text-sm text-ink-muted">{COPY.customer.noOffers}</p>
          ) : (
            <>
              {!designerChosen && visibleProposals.length > 1 && (
                <DesignListFilters
                  filters={offerFilters}
                  onChange={setOfferFilters}
                />
              )}
              {filteredProposals.map((p) => (
                <ProposalCard
                  key={p.id}
                  proposal={p}
                  showStatus={
                    !designerChosen && status === REQUEST_STATUSES.OPEN
                  }
                  canAccept={
                    status === REQUEST_STATUSES.OPEN && p.status === "pending"
                  }
                  accepting={busyKey === `accept-${p.id}`}
                  onAccept={onAccept ? () => onAccept(p.id) : undefined}
                />
              ))}
            </>
          )}
        </div>
      )}
    </Card>
  );
}

export default CustomerRequestCard;
