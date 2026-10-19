import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { MainLayout } from "./MainLayout";

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null, logout: vi.fn() }) }));
function renderLayout(role: string) { return render(<MemoryRouter><MainLayout role={role} /></MemoryRouter>); }

describe("MainLayout emergency navigation", () => {
  it.each([
    ["HOSPITAL", "/hospital/emergency", "Monitor Emergencies"],
    ["MEDICALCENTER", "/medicalcenter/emergency", "Monitor Emergencies"],
    ["STAFF", "/medicalcenter/emergency", "Monitor Emergencies"],
    ["LAB_STAFF", "/medicalcenter/emergency", "Monitor Emergencies"],
    ["MEDICAL_STAFF", "/medicalcenter/emergency", "Monitor Emergencies"],
    ["DONOR", "/emergency", "Raise Emergency"],
    ["USER", "/emergency", "Raise Emergency"],
  ])("routes %s emergency navigation to %s", (role, target, label) => {
    renderLayout(role);
    const links = screen.getAllByRole("link");
    expect(links.some(link => link.getAttribute("href") === target && link.textContent?.includes(label))).toBe(true);
  });
  it("preserves both admin sidebar and header emergency routes", () => {
    renderLayout("ADMIN");
    expect(screen.getByRole("link", { name: "Monitor Emergencies" }).getAttribute("href")).toBe("/hospital/emergency");
    expect(screen.getByRole("link", { name: "Raise Emergency" }).getAttribute("href")).toBe("/emergency");
  });
  it("provides accessible mobile menu controls and responsive navigation", () => {
    renderLayout("DONOR");
    expect(screen.getByRole("button", { name: "Open navigation menu" })).toBeInTheDocument();
    expect(screen.getByRole("navigation").className).toContain("overflow-y-auto");
  });
});
