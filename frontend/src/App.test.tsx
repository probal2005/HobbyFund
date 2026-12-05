import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import App from "./App";

beforeEach(() => { localStorage.clear(); vi.spyOn(window, "scrollTo").mockImplementation(() => {}); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("workspace pages", () => {
  it("navigates from the overview to standalone planner and settings pages", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><App /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Savings overview" })).toBeVisible();
    await user.click(screen.getByRole("link", { name: "Planner" }));
    expect(screen.getByRole("heading", { name: "Budget planner" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Savings overview" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Settings" }));
    expect(screen.getByRole("heading", { name: "Workspace backups" })).toBeVisible();
  });
  it("starts a new workspace at zero and links to the first deposit", () => {
    render(<MemoryRouter><App /></MemoryRouter>);
    expect(screen.getAllByText("₹0").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Add your first deposit" })).toHaveAttribute("href", "/accounts");
    expect(JSON.parse(localStorage.getItem("hobbyfund-v1") ?? "{}")).toMatchObject({
      items: [], budget: 0, accounts: [],
    });
  });

  it("removes an untouched starter goal and preserves an edited goal", () => {
    const camera = {
      id: 1, name: "Sony Alpha Camera", category: "Photography", emoji: "📷",
      price: 32000, saved: 18500, priority: "High", link: "", tint: "from-indigo-500/20 to-violet-500/5",
    };
    const guitar = {
      id: 2, name: "Acoustic Guitar", category: "Music", emoji: "🎸",
      price: 8500, saved: 6300, priority: "Medium", link: "", tint: "from-orange-500/20 to-amber-500/5",
    };
    localStorage.setItem("hobbyfund-v1", JSON.stringify({ language: "en", items: [camera, guitar] }));
    render(<MemoryRouter initialEntries={["/wishlist"]}><App /></MemoryRouter>);
    expect(screen.queryByRole("heading", { name: camera.name })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: guitar.name })).toBeVisible();
  });

  it("filters the wishlist and reports an empty result", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={["/wishlist"]}><App /></MemoryRouter>);
    await user.type(screen.getByRole("textbox", { name: "Search wishlist…" }), "no match");
    expect(screen.getByText("No wishlist items found.")).toBeVisible();
  });

  it("restores a saved wishlist and displays fractional prices", () => {
    localStorage.setItem("hobbyfund-v1", JSON.stringify({
      language: "en",
      items: [{ id: 1, name: "Small target", category: "Other", price: 0.01, saved: 0 }],
    }));
    render(<MemoryRouter initialEntries={["/wishlist"]}><App /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Small target" })).toBeVisible();
    expect(screen.getAllByText("₹0.01").length).toBeGreaterThan(0);
    expect(screen.queryByText("Sony Alpha Camera")).not.toBeInTheDocument();
  });

  it("updates the document language and remembers the preference", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<MemoryRouter initialEntries={["/wishlist"]}><App /></MemoryRouter>);
    await user.click(screen.getByRole("button", { name: "বাংলা" }));
    expect(document.documentElement.lang).toBe("bn");
    unmount();
    render(<MemoryRouter initialEntries={["/wishlist"]}><App /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "English" })).toBeVisible();
  });
});
