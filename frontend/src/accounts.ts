export const accountTypes = ["bank", "upi", "cash", "wallet"] as const;
export const transactionKinds = ["deposit", "withdrawal", "reserve", "release", "purchase"] as const;
export type AccountType = typeof accountTypes[number];
export type TransactionKind = typeof transactionKinds[number];

export type Transaction = {
  id: string;
  kind: TransactionKind;
  paise: number;
  date: string;
  note: string;
  goalId?: number;
  goalName?: string;
};

export type SavingsAccount = {
  id: string;
  name: string;
  type: AccountType;
  transactions: Transaction[];
  archived?: boolean;
};

export const ledgerLimit = 100_000_000_000_000;
export const accountLimit = 100;
export const transactionLimit = 10_000;

export function amountToPaise(value: string) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim().replace(/^\./, "0."));
  if (!match) return 0;
  const amount = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(amount) && amount <= ledgerLimit ? amount : 0;
}

export function ledgerFor(account: SavingsAccount) {
  let balance = 0;
  let reserved = 0;
  const allocations = new Map<number, number>();
  const purchases = new Map<number, number>();
  const rows = account.transactions.map((entry) => {
    const { kind, paise, goalId } = entry;
    const deposit = kind === "deposit";
    const withdrawal = kind === "withdrawal" || kind === "purchase";
    const existing = goalId === undefined ? 0 : allocations.get(goalId) ?? 0;
    const change = kind === "reserve" ? paise : kind === "release" ? -paise
      : kind === "purchase" ? -Math.min(paise, existing) : 0;
    if (goalId !== undefined && (change || kind === "purchase")) {
      const allocation = (allocations.get(goalId) ?? 0) + change;
      if (allocation < 0) throw new Error("Allocation exceeds reserved funds");
      allocations.set(goalId, allocation);
      if (kind === "purchase") purchases.set(goalId, (purchases.get(goalId) ?? 0) + paise);
    }
    balance += deposit ? paise : withdrawal ? -paise : 0;
    reserved += change;
    if (balance > ledgerLimit || balance < reserved || reserved < 0) throw new Error("Invalid account balance");
    return { entry, deposit: deposit ? paise : 0, withdrawal: withdrawal ? paise : 0, balance, reserved, available: balance - reserved };
  });
  return { balance, reserved, available: balance - reserved, allocations, purchases, rows };
}

export function fundingByGoal(accounts: SavingsAccount[]) {
  const funding = new Map<number, { reserved: number; spent: number }>();
  for (const account of accounts) {
    const { allocations, purchases } = ledgerFor(account);
    for (const [id, reserved] of allocations) {
      const current = funding.get(id) ?? { reserved: 0, spent: 0 };
      funding.set(id, { reserved: current.reserved + reserved, spent: current.spent + (purchases.get(id) ?? 0) });
    }
  }
  return funding;
}

export function purchaseCapacity(account: SavingsAccount, goalId: number) {
  if (account.archived || account.transactions.length >= transactionLimit) return 0;
  const ledger = ledgerFor(account);
  return ledger.available + (ledger.allocations.get(goalId) ?? 0);
}

export function completeAccountPurchase(accounts: SavingsAccount[], accountId: string, purchase: Transaction) {
  const selected = accounts.find(({ id }) => id === accountId);
  const goalId = purchase.goalId;
  if (goalId === undefined || purchase.kind !== "purchase" || purchase.paise < 0 ||
      (purchase.paise > 0 && (!selected || purchaseCapacity(selected, goalId) < purchase.paise))) throw new Error("Insufficient funds");
  return accounts.map((account) => {
    const entry = purchase.paise > 0 && account.id === accountId ? purchase : undefined;
    const reserved = ledgerFor(account).allocations.get(goalId) ?? 0;
    const release = reserved - (entry?.paise ?? 0);
    if (!entry && release <= 0) return account;
    if (account.transactions.length + Number(!!entry) + Number(release > 0) > transactionLimit) throw new Error("Statement limit");
    const transactions = [...account.transactions];
    if (entry) transactions.push(entry);
    if (release > 0) transactions.push({
      ...purchase, id: `${purchase.id}-release`, kind: "release", paise: release, note: "",
    });
    const updated = { ...account, transactions };
    ledgerFor(updated);
    return updated;
  });
}

export function statementCsv(account: SavingsAccount, labels: Record<TransactionKind, string>) {
  const text = (value: string) => {
    const safe = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const money = (paise: number) => (paise / 100).toFixed(2);
  return [
    "Date,Type,Product,Description,Deposit (INR),Withdrawal (INR),Balance (INR),Reserved (INR),Available (INR)",
    ...ledgerFor(account).rows.map(({ entry, deposit, withdrawal, balance, reserved, available }) =>
      [text(entry.date), text(labels[entry.kind]), text(entry.goalName ?? ""), text(entry.note), money(deposit), money(withdrawal), money(balance), money(reserved), money(available)].join(",")),
  ].join("\r\n");
}
