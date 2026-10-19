import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ForgotPasswordPage } from "./ForgotPasswordPage";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("ForgotPasswordPage", () => {
  it("explains password recovery is unavailable without offering a fake submission", () => {
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);

    expect(screen.getByText(/password recovery is currently unavailable/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /send reset link/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/check your email/i)).not.toBeInTheDocument();
  });
});
