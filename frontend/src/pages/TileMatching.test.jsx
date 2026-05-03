import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import TileMatching from "./TileMatching";
import { NotificationProvider } from "../context/NotificationContext";
import * as ai from "../api/ai";
import { IMAGE_UPLOAD_MAX_BYTES } from "../utils/imageUpload";

vi.mock("../api/ai", () => ({
  tileMatch: vi.fn(),
}));

function renderPage() {
  return render(
    <NotificationProvider>
      <TileMatching />
    </NotificationProvider>
  );
}

describe("TileMatching", () => {
  beforeEach(() => {
    ai.tileMatch.mockReset();
  });

  it("shows upload zone initially", () => {
    renderPage();
    expect(screen.getByText(/AI Tile Matching/i)).toBeInTheDocument();
    expect(screen.getByText(/Drop a tile image here/i)).toBeInTheDocument();
  });

  it("shows validation error when file is too large", async () => {
    const user = userEvent.setup();
    renderPage();
    const input = document.querySelector('input[type="file"]');
    const tooBig = new File(
      [new Uint8Array(IMAGE_UPLOAD_MAX_BYTES + 1)],
      "huge.png",
      { type: "image/png" }
    );
    await user.upload(input, tooBig);
    expect(
      await screen.findByText(/5 MB or smaller/i)
    ).toBeInTheDocument();
  });

  it("runs tile match and shows results grid", async () => {
    const user = userEvent.setup();
    ai.tileMatch.mockResolvedValue({
      data: {
        results: [
          {
            rank: 1,
            similarity: 91,
            tile: {
              id: 2,
              name: "Catalog Tile",
              category: "Stone",
              color: "Grey",
              price: 120,
              supplier: "S",
              image_url: null,
            },
          },
        ],
      },
    });
    renderPage();
    const input = document.querySelector('input[type="file"]');
    const file = new File(["fake"], "tile.png", { type: "image/png" });
    await user.upload(input, file);

    await user.click(
      screen.getByRole("button", { name: /Find similar tiles/i })
    );

    await waitFor(() => {
      expect(screen.getByText(/Similar tiles/i)).toBeInTheDocument();
    });
    expect(screen.getByText("Catalog Tile")).toBeInTheDocument();
    expect(ai.tileMatch).toHaveBeenCalledWith(file);
  });

  it("shows analysis error when API fails", async () => {
    const user = userEvent.setup();
    ai.tileMatch.mockRejectedValue({
      response: { data: { error: "No tiles in catalog. Please check back later." } },
    });
    renderPage();
    const input = document.querySelector('input[type="file"]');
    await user.upload(input, new File(["x"], "t.png", { type: "image/png" }));

    await user.click(
      screen.getByRole("button", { name: /Find similar tiles/i })
    );

    expect(
      await screen.findByText(/No tiles in catalog/i)
    ).toBeInTheDocument();
  });
});
