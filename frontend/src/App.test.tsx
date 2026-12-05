import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "./App";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("wishlist dashboard", () => {
  it("filters the wishlist and reports an empty result", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByRole("textbox", { name: "Search wishlist…" }), "no match");
    expect(screen.getByText("No wishlist items found.")).toBeVisible();
  });

  it("restores a saved wishlist and displays fractional prices", () => {
    localStorage.setItem("hobbyfund-v1", JSON.stringify({
      language: "en",
      items: [{ id: 1, name: "Small target", category: "Other", price: 0.01, saved: 0 }],
    }));
    render(<App />);
    expect(screen.getByRole("heading", { name: "Small target" })).toBeVisible();
    expect(screen.getAllByText("₹0.01").length).toBeGreaterThan(0);
    expect(screen.queryByText("Sony Alpha Camera")).not.toBeInTheDocument();
  });

  it("updates the document language and remembers the preference", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.click(screen.getByRole("button", { name: "বাংলা" }));
    expect(document.documentElement.lang).toBe("bn");
    unmount();
    render(<App />);
    expect(screen.getByRole("button", { name: "English" })).toBeVisible();
  });
});
