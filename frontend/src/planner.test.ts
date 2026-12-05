import { describe, expect, it } from "vitest";
import { contributionsFor, nextReminder, parseWorkspace, remainingFor, weeklyNeed, withContributions } from "./planner";

const legacy = {
  id: 1, name: "Camera", category: "Photography", price: 900, saved: 200,
  link: "", priority: "High", targetDate: "2027-01-12",
};

describe("workspace data and planning", () => {
  it("preserves existing balances and applies contribution history in paise", () => {
    const goal = parseWorkspace({ items: [legacy], language: "en" }).items[0];
    const history = contributionsFor(goal);
    expect(history[0].amount).toBe(200);
    const updated = withContributions(goal, [...history, { id: "new", amount: 10.01, date: "2027-01-01", note: "Gift" }]);
    expect(updated.saved).toBe(210.01);
    expect(remainingFor(updated)).toBe(689.99);
    expect(withContributions(updated, history).saved).toBe(200);
  });

  it("validates dates and strips unsupported product links", () => {
    expect(() => parseWorkspace({ items: [{ ...legacy, targetDate: "2027-02-30" }], language: "en" })).toThrow();
    const workspace = parseWorkspace({ items: [{ ...legacy, link: "javascript:alert(1)" }], language: "bn" });
    expect(workspace.items[0].link).toBe("");
    expect(workspace.budget).toBe(0);
  });

  it("rounds the weekly target and handles month-end reminders", () => {
    const goal = parseWorkspace({ items: [legacy], language: "en" }).items[0];
    expect(weeklyNeed(goal, "2026-12-29")).toBe(350);
    expect(weeklyNeed(goal, "2027-01-12")).toBeNull();
    expect(nextReminder("2027-01-31", "monthly")).toBe("2027-02-28");
    expect(nextReminder("2028-01-31", "monthly")).toBe("2028-02-29");
  });
});
