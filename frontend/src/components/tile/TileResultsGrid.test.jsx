import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import TileResultsGrid from "./TileResultsGrid";

describe("TileResultsGrid", () => {
  it("renders empty message when no results", () => {
    render(<TileResultsGrid results={[]} onSelect={() => {}} />);
    expect(screen.getByText(/No matches to display/i)).toBeInTheDocument();
  });

  it("renders tiles and calls onSelect when a card is clicked", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const results = [
      {
        rank: 1,
        similarity: 92.4,
        tile: {
          id: 1,
          name: "White Marble",
          category: "Marble",
          color: "White",
          price: 100,
          supplier: "Acme",
          image_url: "https://example.com/t.jpg",
        },
      },
    ];
    render(<TileResultsGrid results={results} onSelect={onSelect} />);
    expect(screen.getByText("White Marble")).toBeInTheDocument();
    expect(screen.getByText(/Match: 92%/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /white marble/i }));
    expect(onSelect).toHaveBeenCalledWith(results[0]);
  });
});
