import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  findAcceptedOfferCelebration,
  findFirstOfferCelebration,
  markAcceptedOfferCelebrationSeen,
  markFirstOfferCelebrationSeen,
} from "../utils/celebrationStorage";

/**
 * @param {'first-offer' | 'accepted-offer'} kind
 * @param {Array} items
 * @param {boolean} loading
 */
export function useCelebration(kind, items, loading) {
  const { t } = useTranslation();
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

  const title =
    active?.kind === "first-offer"
      ? t("celebration.firstOfferTitle")
      : t("celebration.acceptedTitle");
  const message =
    active?.kind === "first-offer"
      ? t("celebration.firstOfferMessage")
      : t("celebration.acceptedMessage");

  return {
    open: Boolean(active),
    title,
    message,
    dismiss,
  };
}
