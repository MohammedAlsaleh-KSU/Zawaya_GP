import { describe, expect, it } from "vitest";
import { applyDesignFilters, DEFAULT_DESIGN_FILTERS } from "./designFilters";

describe("designFilters", () => {
  const items = [
    { id: 1, budget: "3000", created_at: "2026-01-01T00:00:00Z" },
    { id: 2, budget: "12000", created_at: "2026-02-01T00:00:00Z" },
    { id: 3, budget: "20000", created_at: "2026-03-01T00:00:00Z" },
  ];

  it("sorts high to low by amount", () => {
    const result = applyDesignFilters(
      items,
      { ...DEFAULT_DESIGN_FILTERS, sort: "price_high" },
      (r) => Number(r.budget),
    );
    expect(result.map((r) => r.id)).toEqual([3, 2, 1]);
  });

  it("sorts newest first by date", () => {
    const result = applyDesignFilters(
      items,
      DEFAULT_DESIGN_FILTERS,
      (r) => Number(r.budget),
      (r) => r.created_at,
    );
    expect(result.map((r) => r.id)).toEqual([3, 2, 1]);
  });
});
