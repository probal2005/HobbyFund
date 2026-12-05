import { accountLimit, accountTypes, ledgerFor, ledgerLimit, transactionKinds, transactionLimit, type SavingsAccount } from "./accounts";

export type Language = "en" | "bn";
export type GoalStatus = "active" | "paused" | "purchased" | "archived";
export type Cadence = "off" | "weekly" | "monthly";
export type Entry = { id: string; amount: number; date: string; note: string };
export type HobbyItem = {
  id: number;
  name: string;
  category: string;
  emoji: string;
  price: number;
  saved: number;
  priority: "High" | "Medium" | "Low";
  link: string;
  image?: string;
  tint: string;
  status?: GoalStatus;
  targetDate?: string;
  allocation?: number;
  reminder?: { cadence: Cadence; due: string };
  contributions?: Entry[];
  prices?: Entry[];
};
export type Workspace = { items: HobbyItem[]; language: Language; budget: number; accounts?: SavingsAccount[] };

export const statuses: GoalStatus[] = ["active", "paused", "purchased", "archived"];
export const cadences: Cadence[] = ["off", "weekly", "monthly"];
export const priorities = ["High", "Medium", "Low"] as const;
export const maxAmount = 1_000_000_000_000;
const day = 86_400_000;

export const cents = (value: number) => Math.round(value * 100);
export const validAmount = (value: unknown, min = 0): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= maxAmount;
export const remainingFor = (item: HobbyItem) => Math.max(0, cents(item.price) - cents(item.saved)) / 100;
export const statusOf = (item: HobbyItem) => item.status ?? "active";

export function calendarDate(value = new Date()) {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * day).toISOString().slice(0, 10);
}

export function nextReminder(date: string, cadence: Cadence) {
  if (cadence !== "monthly") return addDays(date, 7);
  const next = new Date(date);
  const originalDay = next.getUTCDate();
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(originalDay, last));
  return next.toISOString().slice(0, 10);
}

export function weeklyNeed(item: HobbyItem, today: string) {
  if (!item.targetDate || item.targetDate <= today) return null;
  const weeks = Math.max(1, Math.ceil((Date.parse(item.targetDate) - Date.parse(today)) / (7 * day)));
  return Math.ceil(cents(remainingFor(item)) / weeks) / 100;
}

export function contributionsFor(item: HobbyItem): Entry[] {
  return item.contributions ?? (item.saved ? [{ id: "opening", amount: item.saved, date: "", note: "" }] : []);
}

export function withContributions(item: HobbyItem, entries: Entry[]): HobbyItem {
  return { ...item, contributions: entries, saved: entries.reduce((sum, entry) => sum + cents(entry.amount), 0) / 100 };
}

export function validImage(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  if (value.length <= 180_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return value;
  if (value.length <= 2048 && value.startsWith("https://")) return safeLink(value) || undefined;
}

export function safeLink(value: string) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function entries(value: unknown, opening = false): Entry[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 10_000) throw new Error("Invalid history");
  const ids = new Set<string>();
  return value.map((entry) => {
    if (!record(entry) || typeof entry.id !== "string" || !entry.id || ids.has(entry.id) ||
      !validAmount(entry.amount, 0.01) || !(validDate(entry.date) || (opening && entry.date === "")) ||
      typeof entry.note !== "string" || entry.note.length > 280) throw new Error("Invalid entry");
    ids.add(entry.id);
    return { id: entry.id, amount: entry.amount, date: entry.date, note: entry.note };
  });
}

function parseAccounts(value: unknown, goalIds: Set<number>): SavingsAccount[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > accountLimit) throw new Error("Invalid accounts");
  const accountIds = new Set<string>();
  return value.map((account) => {
    if (!record(account) || typeof account.id !== "string" || !account.id || account.id.length > 80 ||
      accountIds.has(account.id) || typeof account.name !== "string" || !account.name.trim() ||
      account.name.length > 80 || !Array.isArray(account.transactions) || account.transactions.length > transactionLimit) {
      throw new Error("Invalid account");
    }
    const type = accountTypes.find((option) => option === account.type);
    if (!type) throw new Error("Invalid account type");
    accountIds.add(account.id);
    const ids = new Set<string>();
    const transactions = account.transactions.map((entry) => {
      if (!record(entry) || typeof entry.id !== "string" || !entry.id || entry.id.length > 80 || ids.has(entry.id) ||
        typeof entry.paise !== "number" || !Number.isSafeInteger(entry.paise) || entry.paise < 1 || entry.paise > ledgerLimit ||
        !validDate(entry.date) || typeof entry.note !== "string" || entry.note.length > 280) throw new Error("Invalid transaction");
      const kind = transactionKinds.find((option) => option === entry.kind);
      if (!kind) throw new Error("Invalid transaction type");
      ids.add(entry.id);
      const base = { id: entry.id, kind, paise: entry.paise, date: entry.date, note: entry.note };
      if (kind === "deposit" || kind === "withdrawal") return base;
      if (typeof entry.goalId !== "number" || !Number.isSafeInteger(entry.goalId) || entry.goalId < 1 ||
        entry.goalId > Number.MAX_SAFE_INTEGER - 2_000 || typeof entry.goalName !== "string" ||
        !entry.goalName.trim() || entry.goalName.length > 120) throw new Error("Invalid linked goal");
      return { ...base, goalId: entry.goalId, goalName: entry.goalName };
    });
    const result = { id: account.id, name: account.name, type, transactions, ...(account.archived === true ? { archived: true } : {}) };
    for (const [goalId, reserved] of ledgerFor(result).allocations) {
      if (reserved && !goalIds.has(goalId)) throw new Error("Missing linked goal");
    }
    return result;
  });
}

export function parseWorkspace(value: unknown): Workspace {
  if (!record(value) || !Array.isArray(value.items) || value.items.length > 2_000 ||
    (value.language !== "en" && value.language !== "bn") || (value.budget !== undefined && !validAmount(value.budget))) {
    throw new Error("Invalid workspace");
  }
  const ids = new Set<number>();
  const items = value.items.map((item) => {
    if (!record(item) || typeof item.id !== "number" || !Number.isSafeInteger(item.id) ||
      item.id < 1 || item.id > Number.MAX_SAFE_INTEGER - 2_000 || ids.has(item.id) || typeof item.name !== "string" || !item.name.trim() ||
      item.name.length > 120 || typeof item.category !== "string" || !validAmount(item.price, 0.01) ||
      !validAmount(item.saved)) throw new Error("Invalid goal");
    ids.add(item.id);
    if (item.targetDate && !validDate(item.targetDate)) throw new Error("Invalid target date");
    if (item.allocation !== undefined && !validAmount(item.allocation)) throw new Error("Invalid allocation");
    const goal: HobbyItem = {
      id: item.id,
      name: item.name,
      category: item.category,
      emoji: typeof item.emoji === "string" ? item.emoji.slice(0, 16) : "✨",
      price: item.price,
      saved: item.saved,
      priority: priorities.find((priority) => priority === item.priority) ?? "Medium",
      image: validImage(item.image),
      link: typeof item.link === "string" ? safeLink(item.link) : "",
      tint: "from-violet-500/20 to-indigo-500/5",
      status: statuses.find((status) => status === item.status) ?? "active",
      targetDate: typeof item.targetDate === "string" ? item.targetDate : "",
      allocation: item.allocation ?? 0,
      prices: entries(item.prices),
    };
    if (typeof item.tint === "string" && /^from-[\w/-]+ to-[\w/-]+$/.test(item.tint)) goal.tint = item.tint;
    if (record(item.reminder)) {
      const cadence = cadences.find((option) => option === (item.reminder as Record<string, unknown>).cadence);
      if (cadence && cadence !== "off" && validDate(item.reminder.due)) goal.reminder = { cadence, due: item.reminder.due };
    }
    if (item.contributions === undefined) return goal;
    const restored = withContributions(goal, entries(item.contributions, true));
    if (!validAmount(restored.saved)) throw new Error("Invalid savings total");
    return restored;
  });
  return { items, language: value.language, budget: value.budget ?? 0, accounts: parseAccounts(value.accounts, ids) };
}
