import { useCallback, useEffect, useState } from "react";
import {
  findAcceptedOfferCelebration,
  findFirstOfferCelebration,
  markAcceptedOfferCelebrationSeen,
  markFirstOfferCelebrationSeen,
} from "../utils/celebrationStorage";

export const CELEBRATION_COPY = {
  firstOffer: {
    title: "Good news!",
    message: "You received your first offer 🎉",
  },
  acceptedOffer: {
    title: "Congratulations!",
    message: "Your offer was accepted 🎉",
  },
};

/**
 * @param {'first-offer' | 'accepted-offer'} kind
 * @param {Array} items
 * @param {boolean} loading
 */
export function useCelebration(kind, items, loading) {
  const [active, setActive] = useState(null);

  const scan = useCallback(() => {
    if (kind === "first-offer") {
      return findFirstOfferCelebration(items);
    }
    return findAcceptedOfferCelebration(items);
  }, [kind, items]);

  useEffect(() => {
    if (loading) return;
    const next = scan();
    setActive(next);
  }, [loading, scan]);

  const dismiss = useCallback(() => {
    if (!active) return;
    if (active.kind === "first-offer") {
      markFirstOfferCelebrationSeen(active.requestId);
    } else if (active.kind === "accepted-offer") {
      markAcceptedOfferCelebrationSeen(active.proposalId);
    }
    setActive(null);
    const next = scan();
    if (next) {
      window.setTimeout(() => setActive(next), 400);
    }
  }, [active, scan]);

  const copy =
    active?.kind === "first-offer"
      ? CELEBRATION_COPY.firstOffer
      : CELEBRATION_COPY.acceptedOffer;

  return {
    open: Boolean(active),
    title: copy.title,
    message: copy.message,
    dismiss,
  };
}
