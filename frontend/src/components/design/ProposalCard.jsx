import { useTranslation } from "react-i18next";
import Button from "../Button";
import StatusBadge from "./StatusBadge";
import { formatMoney, formatDash } from "../../utils/locale";

/**
 * @param {{
 *   proposal: object,
 *   canAccept?: boolean,
 *   accepting?: boolean,
 *   onAccept?: () => void,
 *   showStatus?: boolean,
 * }} props
 */
function ProposalCard({ proposal: p, canAccept, accepting, onAccept, showStatus = false }) {
  const { t } = useTranslation();

  const designerLabel = p.designer_username
    ? t("common.designerUsername", { username: p.designer_username })
    : t("common.designerNumber", { id: p.designer_id ?? formatDash() });

  const priceLabel = p.price != null ? formatMoney(p.price) : formatDash();

  return (
    <article className="rounded-sm border border-sand-deep/70 bg-sand/40 p-4 transition-shadow hover:shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-heritage">{designerLabel}</p>
            {showStatus ? <StatusBadge status={p.status} kind="proposal" /> : null}
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-muted">
                {t("design.proposal.price")}
              </dt>
              <dd className="font-semibold text-heritage tabular-nums">{priceLabel}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-muted">
                {t("design.proposal.timeline")}
              </dt>
              <dd className="font-medium text-ink">{p.expected_time || formatDash()}</dd>
            </div>
          </dl>
          {p.message ? (
            <p className="mt-3 text-sm text-ink-muted whitespace-pre-wrap leading-relaxed border-l-2 border-accent/40 pl-3">
              {p.message}
            </p>
          ) : null}
          {(p.contact_phone || p.contact_email) && (
            <div className="mt-4 flex flex-wrap gap-4 text-sm">
              {p.contact_phone ? (
                <a
                  href={`tel:${String(p.contact_phone).replace(/\s/g, "")}`}
                  className="font-medium text-accent-dim hover:text-heritage underline underline-offset-2"
                >
                  {p.contact_phone}
                </a>
              ) : null}
              {p.contact_email ? (
                <a
                  href={`mailto:${encodeURIComponent(p.contact_email)}`}
                  className="font-medium text-accent-dim hover:text-heritage underline underline-offset-2 break-all"
                >
                  {p.contact_email}
                </a>
              ) : null}
            </div>
          )}
        </div>
        {canAccept && onAccept ? (
          <Button type="button" disabled={accepting} onClick={onAccept}>
            {accepting ? t("common.selecting") : t("design.acceptOffer")}
          </Button>
        ) : null}
      </div>
    </article>
  );
}

export default ProposalCard;
