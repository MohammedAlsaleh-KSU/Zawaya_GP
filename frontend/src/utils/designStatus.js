export const REQUEST_STATUSES = {
  OPEN: "open",
  IN_PROGRESS: "in_progress",
  DELIVERED: "delivered",
  COMPLETED: "completed",
  DISPUTED: "disputed",
};

export function requestStatusLabel(status) {
  switch (status) {
    case REQUEST_STATUSES.OPEN:
      return "Open for offers";
    case REQUEST_STATUSES.IN_PROGRESS:
      return "In progress";
    case REQUEST_STATUSES.DELIVERED:
      return "Ready for your review";
    case REQUEST_STATUSES.COMPLETED:
      return "Completed";
    case REQUEST_STATUSES.DISPUTED:
      return "Under review";
    default:
      return status?.replace(/_/g, " ") || "—";
  }
}

export function proposalStatusLabel(status) {
  switch (status) {
    case "pending":
      return "Awaiting customer";
    case "accepted":
      return "Selected";
    case "rejected":
      return "Not selected";
    default:
      return status || "—";
  }
}

const REQUEST_STYLES = {
  [REQUEST_STATUSES.OPEN]: {
    badge: "bg-sky-100 text-sky-900 ring-1 ring-sky-200/80",
    step: "bg-sky-500 border-sky-500 text-white",
    stepMuted: "border-sky-200 text-sky-600",
  },
  [REQUEST_STATUSES.IN_PROGRESS]: {
    badge: "bg-amber-100 text-amber-900 ring-1 ring-amber-200/80",
    step: "bg-amber-500 border-amber-500 text-white",
    stepMuted: "border-amber-200 text-amber-700",
  },
  [REQUEST_STATUSES.DELIVERED]: {
    badge: "bg-violet-100 text-violet-900 ring-1 ring-violet-200/80",
    step: "bg-violet-500 border-violet-500 text-white",
    stepMuted: "border-violet-200 text-violet-700",
  },
  [REQUEST_STATUSES.COMPLETED]: {
    badge: "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-200/80",
    step: "bg-emerald-500 border-emerald-500 text-white",
    stepMuted: "border-emerald-200 text-emerald-700",
  },
  [REQUEST_STATUSES.DISPUTED]: {
    badge: "bg-red-100 text-red-900 ring-1 ring-red-200/80",
    step: "bg-red-500 border-red-500 text-white",
    stepMuted: "border-red-200 text-red-700",
  },
};

const PROPOSAL_STYLES = {
  pending: {
    badge: "bg-stone-100 text-stone-800 ring-1 ring-stone-200/80",
  },
  accepted: {
    badge: "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-200/80",
  },
  rejected: {
    badge: "bg-rose-100 text-rose-900 ring-1 ring-rose-200/80",
  },
};

export function getStatusStyle(status, kind = "request") {
  if (kind === "proposal") {
    return PROPOSAL_STYLES[status] || PROPOSAL_STYLES.pending;
  }
  return REQUEST_STYLES[status] || REQUEST_STYLES[REQUEST_STATUSES.OPEN];
}

export const PROGRESS_STEPS = [
  { key: REQUEST_STATUSES.OPEN, label: "Open" },
  { key: REQUEST_STATUSES.IN_PROGRESS, label: "In progress" },
  { key: REQUEST_STATUSES.DELIVERED, label: "Delivered" },
  { key: REQUEST_STATUSES.COMPLETED, label: "Completed" },
];

export function progressStepIndex(status) {
  if (status === REQUEST_STATUSES.DISPUTED) return -1;
  const i = PROGRESS_STEPS.findIndex((s) => s.key === status);
  return i >= 0 ? i : 0;
}

export function findAcceptedProposal(proposals) {
  if (!Array.isArray(proposals)) return null;
  return proposals.find((p) => p.status === "accepted") ?? null;
}

/** Customer UI: hide offers that were declined when another designer was chosen. */
export function getCustomerVisibleProposals(proposals) {
  if (!Array.isArray(proposals)) return [];
  return proposals.filter((p) => p.status !== "rejected");
}

export function isCompletedRequest(status) {
  return status === REQUEST_STATUSES.COMPLETED;
}

export function partitionCustomerRequests(requests) {
  const list = Array.isArray(requests) ? requests : [];
  return {
    active: list.filter((r) => !isCompletedRequest(r.status)),
    completed: list.filter((r) => isCompletedRequest(r.status)),
  };
}

/** Designer: accepted proposal on a completed request */
export function isCompletedDesignerProject(proposal) {
  return (
    proposal?.status === "accepted" &&
    proposal?.request_status === REQUEST_STATUSES.COMPLETED
  );
}

export function isRejectedDesignerProposal(proposal) {
  return proposal?.status === "rejected";
}

export function isActiveDesignerProject(proposal) {
  if (isRejectedDesignerProposal(proposal)) return false;
  if (proposal?.status === "accepted") {
    return !isCompletedDesignerProject(proposal);
  }
  return proposal?.status === "pending";
}

export function partitionDesignerProposals(proposals) {
  const list = Array.isArray(proposals) ? proposals : [];
  return {
    active: list.filter(isActiveDesignerProject),
    rejected: list.filter(isRejectedDesignerProposal),
    completed: list.filter(isCompletedDesignerProject),
  };
}
