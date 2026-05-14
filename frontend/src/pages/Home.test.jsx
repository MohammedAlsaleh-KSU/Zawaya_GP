import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import Home from "./Home";

function renderHome() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Home />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe("Home", () => {
  it("renders hero and feature areas", () => {
    renderHome();
    expect(screen.getByRole("heading", { name: /^ZAWAYA$/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /AI tile matching/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Smart room ideas/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Make my design/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Supplier hub/i })).toBeInTheDocument();
  });
});
