const PREFIX = "zawaya:celebration:";

function readSet(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function writeSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    /* storage full or private mode */
  }
}

const FIRST_OFFER_KEY = `${PREFIX}first-offer`;
const ACCEPTED_OFFER_KEY = `${PREFIX}accepted-offer`;

export function hasSeenFirstOfferCelebration(requestId) {
  return readSet(FIRST_OFFER_KEY).has(String(requestId));
}

export function markFirstOfferCelebrationSeen(requestId) {
  const set = readSet(FIRST_OFFER_KEY);
  set.add(String(requestId));
  writeSet(FIRST_OFFER_KEY, set);
}

export function hasSeenAcceptedOfferCelebration(proposalId) {
  return readSet(ACCEPTED_OFFER_KEY).has(String(proposalId));
}

export function markAcceptedOfferCelebrationSeen(proposalId) {
  const set = readSet(ACCEPTED_OFFER_KEY);
  set.add(String(proposalId));
  writeSet(ACCEPTED_OFFER_KEY, set);
}

/** @param {Array<{ id: number, proposals?: Array }>} requests */
export function findFirstOfferCelebration(requests) {
  if (!Array.isArray(requests)) return null;
  for (const req of requests) {
    if (hasSeenFirstOfferCelebration(req.id)) continue;
    const count = Array.isArray(req.proposals) ? req.proposals.length : 0;
    if (count > 0) {
      return { kind: "first-offer", requestId: req.id };
    }
  }
  return null;
}

/** @param {Array<{ id: number, status?: string }>} proposals */
export function findAcceptedOfferCelebration(proposals) {
  if (!Array.isArray(proposals)) return null;
  for (const p of proposals) {
    if (p.status !== "accepted") continue;
    if (hasSeenAcceptedOfferCelebration(p.id)) continue;
    return { kind: "accepted-offer", proposalId: p.id };
  }
  return null;
}
