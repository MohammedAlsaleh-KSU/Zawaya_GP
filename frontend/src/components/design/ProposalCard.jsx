import Button from "../Button";
import StatusBadge from "./StatusBadge";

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
  const designerLabel = p.designer_username
    ? `@${p.designer_username}`
    : `Designer #${p.designer_id ?? "—"}`;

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
              <dt className="text-xs uppercase tracking-wide text-ink-muted">Price</dt>
              <dd className="font-semibold text-heritage tabular-nums">
                {p.price != null ? `${Number(p.price).toLocaleString()} SAR` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-muted">Timeline</dt>
              <dd className="font-medium text-ink">{p.expected_time || "—"}</dd>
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
            {accepting ? "Selecting…" : "Accept offer"}
          </Button>
        ) : null}
      </div>
    </article>
  );
}

export default ProposalCard;
