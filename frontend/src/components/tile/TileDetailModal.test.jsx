import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import TileDetailModal from "./TileDetailModal";

describe("TileDetailModal", () => {
  it("renders tile fields when open", () => {
    const onClose = vi.fn();
    const row = {
      rank: 1,
      similarity: 88,
      tile: {
        id: 5,
        name: "Test Tile",
        category: "Ceramic",
        color: "Blue",
        price: 45.5,
        supplier: "Supplier Co",
        image_url: null,
      },
    };
    render(<TileDetailModal open onClose={onClose} row={row} />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Test Tile")).toBeInTheDocument();
    expect(screen.getByText("Ceramic")).toBeInTheDocument();
    expect(screen.getByText(/45\.5/)).toBeInTheDocument();
    expect(screen.getByText("Supplier Co")).toBeInTheDocument();
  });

  it("calls onClose when overlay is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const row = {
      rank: 1,
      similarity: 50,
      tile: {
        id: 1,
        name: "T",
        category: "",
        color: "",
        price: null,
        supplier: "",
        image_url: null,
      },
    };
    render(<TileDetailModal open onClose={onClose} row={row} />);
    await user.click(screen.getByLabelText(/close dialog/i));
    expect(onClose).toHaveBeenCalled();
  });
});
