import { beforeEach, describe, expect, it } from "vitest";
import {
  findAcceptedOfferCelebration,
  findFirstOfferCelebration,
  hasSeenFirstOfferCelebration,
  markFirstOfferCelebrationSeen,
  markAcceptedOfferCelebrationSeen,
  hasSeenAcceptedOfferCelebration,
} from "./celebrationStorage";

describe("celebrationStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows first-offer celebration once per request", () => {
    const requests = [{ id: 5, proposals: [{ id: 1 }] }];
    expect(findFirstOfferCelebration(requests)).toEqual({
      kind: "first-offer",
      requestId: 5,
    });
    markFirstOfferCelebrationSeen(5);
    expect(hasSeenFirstOfferCelebration(5)).toBe(true);
    expect(findFirstOfferCelebration(requests)).toBeNull();
  });

  it("shows accepted-offer celebration once per proposal", () => {
    const proposals = [{ id: 9, status: "accepted" }];
    expect(findAcceptedOfferCelebration(proposals)).toEqual({
      kind: "accepted-offer",
      proposalId: 9,
    });
    markAcceptedOfferCelebrationSeen(9);
    expect(hasSeenAcceptedOfferCelebration(9)).toBe(true);
    expect(findAcceptedOfferCelebration(proposals)).toBeNull();
  });
});
