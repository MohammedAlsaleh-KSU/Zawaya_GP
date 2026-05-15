import { getStatusStyle, requestStatusLabel, proposalStatusLabel } from "../../utils/designStatus";

/**
 * @param {{ status: string, kind?: 'request' | 'proposal', className?: string }} props
 */
function StatusBadge({ status, kind = "request", className = "" }) {
  const style = getStatusStyle(status, kind);
  const label =
    kind === "proposal" ? proposalStatusLabel(status) : requestStatusLabel(status);

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${style.badge} ${className}`}
    >
      {label}
    </span>
  );
}

export default StatusBadge;
