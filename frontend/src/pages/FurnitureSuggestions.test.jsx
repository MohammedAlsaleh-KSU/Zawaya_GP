import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import FurnitureSuggestions from "./FurnitureSuggestions";
import { NotificationProvider } from "../context/NotificationContext";
import * as ai from "../api/ai";

vi.mock("../api/ai", () => ({
  generateRoomImage: vi.fn(),
}));

function renderPage() {
  return render(
    <NotificationProvider>
      <FurnitureSuggestions />
    </NotificationProvider>
  );
}

describe("FurnitureSuggestions", () => {
  beforeEach(() => {
    ai.generateRoomImage.mockReset();
  });

  it("shows upload zone initially", () => {
    renderPage();
    expect(screen.getByText(/Smart furniture suggestions/i)).toBeInTheDocument();
    expect(screen.getByText(/Drop your room photo here/i)).toBeInTheDocument();
  });

  it("validates budget before calling generate", async () => {
    const user = userEvent.setup();
    renderPage();
    const input = document.querySelector('input[type="file"]');
    await user.upload(
      input,
      new File(["x"], "room.png", { type: "image/png" })
    );
    await user.click(
      screen.getByRole("button", { name: /Continue to style/i })
    );
    await user.click(screen.getByRole("button", { name: /Generate design/i }));
    expect(
      await screen.findByText(/Budget is required/i)
    ).toBeInTheDocument();
    expect(ai.generateRoomImage).not.toHaveBeenCalled();
  });

  it("calls generateRoomImage and shows results", async () => {
    const user = userEvent.setup();
    ai.generateRoomImage.mockResolvedValue({
      data: {
        generated_image_url: "https://example.com/gen.jpg",
        furniture_placed: "Sofa, Table",
        selected_items: [
          {
            id: 1,
            name: "Sofa",
            category: "Sofas & armchairs",
            price: 2000,
            image_url: null,
          },
        ],
      },
    });
    renderPage();
    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(["x"], "room.png", { type: "image/png" });
    await user.upload(fileInput, file);

    await user.click(
      screen.getByRole("button", { name: /Continue to style/i })
    );
    await user.type(screen.getByPlaceholderText(/15000/i), "10000");
    await user.click(screen.getByRole("button", { name: /Generate design/i }));

    await waitFor(() => {
      expect(screen.getByText(/Your staged room/i)).toBeInTheDocument();
    });
    expect(ai.generateRoomImage).toHaveBeenCalledWith({
      file,
      theme: "Modern",
      room_type: "Living Room",
      budget: 10000,
      fast: true,
    });
    expect(screen.getByAltText(/AI staged room/i)).toBeInTheDocument();
    expect(screen.getByText("Sofa")).toBeInTheDocument();
  });
});
