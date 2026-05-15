/** Friendly copy for Make My Design */

export const COPY = {
  customer: {
    title: "My design projects",
    subtitle:
      "Post a brief, compare offers, and follow your project from start to finish.",
    newRequest: "Post a new request",
    loading: "Loading your projects…",
    loadError: "We couldn’t load your projects right now. Please try again.",
    emptyAll: "You don’t have any design requests yet.",
    emptyAllCta: "Post your first request",
    emptyActive: "No active projects right now.",
    emptyActiveHint: "Check the Completed tab for finished work.",
    emptyCompleted: "No completed projects yet.",
    emptyCompletedHint:
      "When you approve a delivered design, it will show up here.",
    noOffers: "No offers yet — designers can send proposals while your request is open.",
    deliveredBanner:
      "Your designer has delivered the work. Review it below and approve, or ask for a revision.",
    completedBanner: "All done — thanks for choosing Zawaya.",
    acceptSuccess: "Great choice! Your designer has been selected.",
    approveSuccess: "Wonderful — this project is now complete.",
    rejectSuccess: "Your feedback has been sent to the designer for revision.",
    disputeSuccess:
      "We received your dispute. Our team will review it and contact you soon.",
    disputedBanner:
      "This project is under review by our team. We’ll contact you and your designer soon.",
    emptyFiltered: "No projects match your filters",
    emptyFilteredHint: "Try widening the price range or clear filters.",
    emptyOffersFiltered: "No offers match your filters",
    emptyOffersFilteredHint: "Adjust the offer price range or clear filters.",
  },
  designer: {
    title: "Designer workspace",
    subtitle:
      "Browse open briefs, submit offers, and deliver work your clients will love.",
    loadingOpen: "Finding open requests…",
    loadingMine: "Loading your proposals…",
    loadOpenError: "We couldn’t load open requests. Please try again.",
    loadMineError: "We couldn’t load your proposals. Please try again.",
    emptyOpen: "No open requests right now.",
    emptyOpenHint: "Check back soon — new customer briefs appear here.",
    emptyActive: "No active projects at the moment.",
    emptyActiveHint:
      "Submit offers on open requests, or see finished work in Completed.",
    emptyCompleted: "No completed projects yet.",
    emptyCompletedHint:
      "When a customer approves your delivery, it will appear here.",
    offerSuccess: "Your offer has been sent to the customer.",
    deliverSuccess:
      "Your design has been delivered and is ready for the customer to review.",
    disputeSuccess:
      "We received your dispute. Our team will review it and contact you soon.",
    waitingReview:
      "Delivered — waiting for the customer to approve or request a revision.",
    completedBanner: "Project completed — the customer approved your design.",
    emptyRejected: "No declined offers",
    emptyRejectedHint:
      "When a customer picks another designer, those offers appear here.",
    emptyFiltered: "No projects match your filters",
    emptyFilteredHint: "Try widening the price range or clear filters.",
  },
  create: {
    title: "Post a design request",
    subtitle:
      "Share a sketch or photo, describe what you need, and set your budget. Designers will send you tailored offers.",
    submit: "Post my request",
    submitting: "Posting…",
    success: "Your design request has been posted!",
    validation: "Please check the missing fields and try again.",
    sketchLabel: "Sketch or reference photo",
    sketchHint: "JPG, PNG, or WebP — up to 5 MB",
    descriptionLabel: "What do you need?",
    descriptionPlaceholder:
      "e.g. Modern living room refresh — sofa, coffee table, and warm lighting…",
    budgetLabel: "Your budget (SAR)",
    budgetPlaceholder: "e.g. 15000",
  },
  confirm: {
    accept: {
      title: "Accept this offer?",
      body: "You’ll work with this designer on your project. Other pending offers will be declined.",
      confirm: "Yes, accept offer",
    },
    approve: {
      title: "Approve this design?",
      body: "This marks the project as complete. You won’t be able to request further revisions.",
      confirm: "Approve design",
    },
    reject: {
      title: "Request a revision?",
      body: "The designer will see your feedback and can deliver an updated version.",
      confirm: "Send for revision",
    },
    dispute: {
      title: "Raise a dispute?",
      body: "Tell us what went wrong. Our team will review the project and contact both parties.",
      confirm: "Submit dispute",
      label: "What went wrong?",
      placeholder:
        "Describe the issue in detail (timeline, quality, communication, etc.)…",
    },
    deliver: {
      title: "Mark as delivered?",
      body: "The customer will be notified and can approve or request changes.",
      confirm: "Mark as delivered",
    },
  },
};

export function friendlyDesignError(err, fallback = "Something went wrong. Please try again.") {
  const data = err?.response?.data;
  const fieldMsg = data?.message;
  const raw =
    data?.error ||
    data?.detail ||
    (Array.isArray(fieldMsg) ? fieldMsg[0] : fieldMsg) ||
    (typeof fieldMsg === "string" ? fieldMsg : "") ||
    "";
  const s = String(raw).toLowerCase();
  if (s.includes("unauthorized") || s.includes("not authorized")) {
    return "You don’t have permission to do this action.";
  }
  if (s.includes("not found")) {
    return "We couldn’t find that project. It may have been updated.";
  }
  if (s.includes("no longer open")) {
    return "This request is no longer accepting new offers.";
  }
  if (s.includes("delivered")) {
    return raw || fallback;
  }
  return raw || fallback;
}
