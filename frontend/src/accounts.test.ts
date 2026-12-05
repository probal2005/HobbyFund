import { describe, expect, it } from "vitest";
import { amountToPaise, completeAccountPurchase, fundingByGoal, ledgerFor, statementCsv, type SavingsAccount, type Transaction, type TransactionKind } from "./accounts";
import { parseWorkspace } from "./planner";

const entry = (kind: TransactionKind, paise: number, goalId?: number): Transaction => ({
  id: kind, kind, paise, goalId, goalName: goalId ? "Camera" : undefined, date: "2026-12-05", note: "",
});
const account = (...transactions: Transaction[]): SavingsAccount => ({ id: "bank", name: "Bank", type: "bank", transactions });

describe("savings accounts", () => {
  it("reserves money once and records purchases without counting their amount twice", () => {
    const bank = account(entry("deposit", 1_000_000), entry("reserve", 600_000, 1), entry("purchase", 300_000, 1));
    expect(ledgerFor(bank)).toMatchObject({ balance: 700_000, reserved: 300_000, available: 400_000 });
    expect(fundingByGoal([bank]).get(1)).toEqual({ reserved: 300_000, spent: 300_000 });
  });

  it("blocks withdrawals from reserved funds, and releases a reservation without changing the balance", () => {
    const bank = [entry("deposit", 1_000), entry("reserve", 600, 1)];
    expect(() => ledgerFor(account(...bank, entry("withdrawal", 401)))).toThrow();
    expect(ledgerFor(account(...bank, entry("release", 100, 1)))).toMatchObject({ balance: 1_000, reserved: 500, available: 500 });
    expect(() => ledgerFor(account(...bank, entry("purchase", 1001, 1)))).toThrow();
  });

  it("charges a product once using its own reservation and free cash, and releases its other reservations", () => {
    const bank = account(entry("deposit", 1_000), entry("reserve", 300, 1));
    const cash = { ...account(entry("deposit", 1_000), entry("reserve", 400, 1)), id: "cash" };
    const purchase = entry("purchase", 700, 1);
    const [charged, released] = completeAccountPurchase([bank, cash], bank.id, purchase);
    expect(ledgerFor(charged)).toMatchObject({ balance: 300, reserved: 0, available: 300 });
    expect(ledgerFor(released)).toMatchObject({ balance: 1_000, reserved: 0, available: 1_000 });
    expect(fundingByGoal([charged, released]).get(1)).toEqual({ reserved: 0, spent: 700 });
  });

  it("round-trips accounts with workspace backups and rejects orphan reservations", () => {
    const bank = account(entry("deposit", 1_000), entry("reserve", 600, 1));
    const workspace = { language: "en", budget: 0, items: [{ id: 1, name: "Camera", category: "Other", price: 10, saved: 0 }], accounts: [bank] };
    expect(parseWorkspace(workspace).accounts).toEqual([bank]);
    expect(() => parseWorkspace({ ...workspace, items: [] })).toThrow("Missing linked goal");
  });

  it("validates two decimal places and prevents spreadsheet formula interpretation", () => {
    expect(amountToPaise("0.01")).toBe(1);
    expect(amountToPaise("100.25")).toBe(10_025);
    expect(amountToPaise("1.001")).toBe(0);
    const bank = account({ ...entry("deposit", 101), note: '  =SUM(1,2)' });
    const labels = { deposit: "Deposit", withdrawal: "Withdrawal", reserve: "Reserve", release: "Release", purchase: "Purchase" };
    expect(statementCsv(bank, labels)).toContain(`"'  =SUM(1,2)",1.01,0.00,1.01`);
  });
});
