import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Download, Landmark } from "lucide-react";
import { accountLimit, accountTypes, amountToPaise, fundingByGoal, ledgerFor, ledgerLimit, statementCsv, transactionKinds, transactionLimit, type AccountType, type SavingsAccount, type Transaction, type TransactionKind } from "./accounts";
import { calendarDate, cents, statusOf, type HobbyItem, type Language } from "./planner";
import { downloadFile } from "./PlannerPanel";

type Props = {
  accounts: SavingsAccount[];
  goalId?: number;
  items: HobbyItem[];
  language: Language;
  money: (value: number) => string;
  onCreate: (account: SavingsAccount) => void;
  onManage: (accountId: string, action: "delete" | "archive" | "restore") => void;
  onRecord: (accountId: string, entry: Transaction) => boolean;
};

export default function AccountsPage({ accounts, goalId, items, language, money, onCreate, onManage, onRecord }: Props) {
  const t = (en: string, bn: string) => language === "bn" ? bn : en;
  const linkedGoal = items.find((item) => item.id === goalId);
  const funding = fundingByGoal(accounts);
  const existingFunding = goalId === undefined ? undefined : funding.get(goalId);
  const canReserve = linkedGoal && statusOf(linkedGoal) === "active" &&
    cents(linkedGoal.price) > cents(linkedGoal.saved) + (existingFunding?.reserved ?? 0) + (existingFunding?.spent ?? 0);
  const [kind, setKind] = useState<TransactionKind>(() => canReserve ? "reserve" : existingFunding?.reserved ? "release" : "deposit");
  const [selected, setSelected] = useState(() => accounts.find((account) => {
    const ledger = ledgerFor(account);
    return kind === "reserve" ? ledger.available > 0 : goalId !== undefined && (ledger.allocations.get(goalId) ?? 0) > 0;
  })?.id ?? "");
  const [createOpen, setCreateOpen] = useState(accounts.length === 0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const account = accounts.find(({ id }) => id === selected) ?? accounts[0];
  const ledger = account ? ledgerFor(account) : null;
  const linked = kind === "reserve" || kind === "release" || kind === "purchase";
  const goals = items.filter((item) => kind === "reserve"
    ? statusOf(item) === "active" && cents(item.price) > cents(item.saved) + (funding.get(item.id)?.reserved ?? 0) + (funding.get(item.id)?.spent ?? 0)
    : (ledger?.allocations.get(item.id) ?? 0) > 0);

  const typeLabels: Record<AccountType, string> = { bank: t("Bank savings", "ব্যাংক সঞ্চয়"), upi: "UPI", cash: t("Cash", "নগদ"), wallet: t("Digital wallet", "ডিজিটাল ওয়ালেট") };
  const labels: Record<TransactionKind, string> = {
    deposit: t("Deposit", "জমা"),
    withdrawal: t("Withdrawal", "উত্তোলন"),
    reserve: t("Allocate to product", "পণ্যের জন্য বরাদ্দ"),
    release: t("Release allocation", "বরাদ্দ ফেরত"),
    purchase: t("Record purchase", "কেনাকাটা নথিভুক্ত করুন"),
  };

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const type = accountTypes.find((option) => option === data.get("type"));
    if (!name || !type || accounts.length >= accountLimit) return;
    const id = crypto.randomUUID();
    onCreate({ id, name, type, transactions: [] });
    setSelected(id);
    setCreateOpen(false);
    setKind("deposit");
    setError("");
    setMessage(t("Account created.", "অ্যাকাউন্ট তৈরি হয়েছে।"));
    event.currentTarget.reset();
  }

  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!account || !ledger || account.archived) return;
    const data = new FormData(event.currentTarget);
    const paise = amountToPaise(String(data.get("amount") ?? ""));
    const goal = linked ? goals.find(({ id }) => id === Number(data.get("goal"))) : undefined;
    const availableForGoal = goal ? cents(goal.price) - cents(goal.saved) - (funding.get(goal.id)?.reserved ?? 0) - (funding.get(goal.id)?.spent ?? 0) : 0;
    let limit = ledger.available;
    if (kind === "deposit") limit = ledgerLimit - ledger.balance;
    if (kind === "reserve") limit = Math.min(ledger.available, availableForGoal);
    if (goal && (kind === "release" || kind === "purchase")) limit = ledger.allocations.get(goal.id) ?? 0;
    setMessage("");
    if (!paise || (linked && !goal) || paise > limit || account.transactions.length >= transactionLimit) {
      setError(account.transactions.length >= transactionLimit
        ? t("This account has reached its statement limit.", "এই অ্যাকাউন্টের বিবরণীর সীমা পূর্ণ হয়েছে।")
        : t(`Enter a valid amount up to ${money(Math.max(0, limit) / 100)}.`, `${money(Math.max(0, limit) / 100)} পর্যন্ত বৈধ পরিমাণ লিখুন।`));
      return;
    }
    if (!onRecord(account.id, {
      id: crypto.randomUUID(), kind, paise, date: calendarDate(),
      note: String(data.get("note") ?? "").trim(),
      ...(goal ? { goalId: goal.id, goalName: goal.name } : {}),
    })) {
      setError(t("Could not save this transaction. Reload and try again.", "সংরক্ষণ করা যায়নি। পৃষ্ঠা রিলোড করে আবার চেষ্টা করুন।"));
      return;
    }
    setError("");
    setMessage(t("Transaction recorded.", "লেনদেন নথিভুক্ত হয়েছে।"));
    event.currentTarget.reset();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("Savings accounts", "সঞ্চয় অ্যাকাউন্ট")}</h1>
        <p className="mt-2 text-sm leading-6 text-muted">{t("Track your money manually and reserve it for wishlist products.", "টাকার হিসাব রাখুন এবং উইশলিস্টের পণ্যের জন্য বরাদ্দ করুন।")}</p>
      </div>
      {linkedGoal && <div className="panel flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl p-4 text-sm">
        <strong className="break-words">{linkedGoal.name}</strong>
        <Link className="dashboard-link" to={`/wishlist?goal=${linkedGoal.id}`}>{t("View product", "পণ্য দেখুন")}</Link>
        <Link className="dashboard-link" to={`/savings?goal=${linkedGoal.id}`}>{t("View savings", "সঞ্চয় দেখুন")}</Link>
        <Link className="dashboard-link" to="/accounts">{t("All accounts", "সব অ্যাকাউন্ট")}</Link>
        {account && canReserve && kind !== "reserve" && <button className="planner-button" onClick={() => { setKind("reserve"); setError(""); setMessage(""); }}>
          {t("Allocate to this product", "এই পণ্যের জন্য বরাদ্দ")}
        </button>}
      </div>}
      <div className={account ? "grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]" : "max-w-lg"}>
        {account && ledger && <section className="panel min-w-0 rounded-2xl p-5">
          <h2 className="text-lg font-semibold">{t("Account balances", "অ্যাকাউন্টের ব্যালেন্স")}</h2>
          <label className="mt-3 block text-sm">{t("Select an account", "অ্যাকাউন্ট বাছুন")}
            <select className="planner-input" value={account.id} onChange={(event) => { setSelected(event.target.value); setError(""); setMessage(""); }}>
              {accounts.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {typeLabels[entry.type]}{entry.archived ? t(" · Archived", " · আর্কাইভ") : ""}</option>)}
            </select>
          </label>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              [t("Balance", "ব্যালেন্স"), ledger.balance],
              [t("Reserved for products", "পণ্যের জন্য বরাদ্দ"), ledger.reserved],
              [t("Available to allocate", "বরাদ্দের জন্য উপলব্ধ"), ledger.available],
            ].map(([label, value]) => <div key={label} className="rounded-xl border border-line bg-subtle p-3">
              <dt className="text-xs text-muted">{label}</dt><dd className="mt-1 break-words text-lg font-semibold">{money(Number(value) / 100)}</dd>
            </div>)}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            {account.transactions.length === 0 && <button className="planner-button" onClick={() => {
              if (window.confirm(t("Delete this empty account?", "খালি অ্যাকাউন্ট মুছবেন?"))) onManage(account.id, "delete");
            }}>{t("Delete account", "অ্যাকাউন্ট মুছুন")}</button>}
            {account.archived ? <button className="planner-button" onClick={() => onManage(account.id, "restore")}>{t("Restore account", "অ্যাকাউন্ট ফিরিয়ে আনুন")}</button>
              : account.transactions.length > 0 && ledger.balance === 0 && <button className="planner-button" onClick={() => onManage(account.id, "archive")}>{t("Archive account", "অ্যাকাউন্ট আর্কাইভ করুন")}</button>}
          </div>
          {!account.archived && account.transactions.length > 0 && ledger.balance > 0 && <p className="mt-2 text-xs text-muted">{t("Reach a zero balance before archiving.", "আর্কাইভ করতে আগে ব্যালেন্স শূন্য করুন।")}</p>}
        </section>}
        <details className="panel self-start rounded-2xl p-5" open={createOpen || !account} onToggle={(event) => setCreateOpen(event.currentTarget.open)}>
          <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold"><Landmark aria-hidden="true" size={18} />{t("Create account", "অ্যাকাউন্ট তৈরি করুন")}<ChevronDown aria-hidden="true" className="ml-auto" size={16} /></summary>
          <form className="mt-4 space-y-3" onSubmit={create}>
            <label className="block text-sm">{t("Account name", "অ্যাকাউন্টের নাম")}
              <input className="planner-input" name="name" maxLength={80} required />
            </label>
            <label className="block text-sm">{t("Account type", "অ্যাকাউন্টের ধরন")}
              <select className="planner-input" name="type">{accountTypes.map((option) => <option key={option} value={option}>{typeLabels[option]}</option>)}</select>
            </label>
            <button className="dashboard-action" disabled={accounts.length >= accountLimit}>{t("Add account", "অ্যাকাউন্ট যোগ করুন")}</button>
          </form>
        </details>
      </div>
      {account && ledger && <>
        {!account.archived && <section className="panel rounded-2xl p-5">
          <h2 className="text-lg font-semibold">{t("New transaction", "নতুন লেনদেন")}</h2>
          <form key={account.id} className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={record}>
            <label className="text-sm">{t("Transaction type", "লেনদেনের ধরন")}
              <select className="planner-input" value={kind} onChange={(event) => { setKind(event.target.value as TransactionKind); setError(""); setMessage(""); }}>
                {transactionKinds.map((option) => <option key={option} value={option}>{labels[option]}</option>)}
              </select>
            </label>
            <label className="text-sm">{t("Amount (INR)", "পরিমাণ (INR)")}
              <input className="planner-input" name="amount" inputMode="decimal" required type="number" min="0.01" step="0.01" max={ledgerLimit / 100} />
            </label>
            {linked && <label className="text-sm">{t("Wishlist product", "উইশলিস্টের পণ্য")}
              <select key={kind} className="planner-input" name="goal" required defaultValue={goals.some((goal) => goal.id === goalId) ? String(goalId) : ""}>
                <option value="">{t("Choose a product", "পণ্য বাছুন")}</option>
                {goals.map((goal) => <option key={goal.id} value={goal.id}>{goal.name}</option>)}
              </select>
            </label>}
            <label className="text-sm">{t("Description (optional)", "বিবরণ (ঐচ্ছিক)")}
              <input className="planner-input" name="note" maxLength={280} />
            </label>
            {linked && goals.length === 0 && <p className="text-sm text-muted sm:col-span-2">{t("No eligible wishlist products for this transaction.", "এই লেনদেনের জন্য কোনো পণ্য নেই।")}</p>}
            <div className="sm:col-span-2"><button className="dashboard-action" disabled={linked && goals.length === 0}>{t("Save transaction", "লেনদেন সংরক্ষণ করুন")}</button></div>
          </form>
          {error && <p role="alert" className="mt-3 text-sm text-rose-800">{error}</p>}
        </section>}
        <section className="panel min-w-0 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{t("Account statement", "অ্যাকাউন্ট বিবরণী")}</h2>
            <button className="planner-button" onClick={() => downloadFile(`hobbyfund-statement-${calendarDate()}.csv`, "\ufeff" + statementCsv(account, labels), "text/csv;charset=utf-8")}>
              <Download aria-hidden="true" size={16} />{t("Download CSV", "CSV নামান")}
            </button>
          </div>
          {ledger.rows.length ? <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label={t("Transactions", "লেনদেন")}>
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className="text-muted"><tr>
                {[t("Date", "তারিখ"), t("Transaction", "লেনদেন"), t("Deposit", "জমা"), t("Withdrawal", "উত্তোলন"), t("Balance", "ব্যালেন্স"), t("Reserved", "বরাদ্দ"), t("Available", "উপলব্ধ")].map((label) => <th className="px-3 py-2 font-medium" scope="col" key={label}>{label}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-line">
                {[...ledger.rows].reverse().map(({ entry, deposit, withdrawal, balance, reserved, available }) => <tr key={entry.id}>
                  <td className="px-3 py-3"><time dateTime={entry.date}>{entry.date}</time></td>
                  <td className="max-w-56 whitespace-normal break-words px-3 py-3">{labels[entry.kind]}{entry.goalName && (items.some(({ id }) => id === entry.goalId)
                    ? <Link className="dashboard-link block text-xs" to={`/wishlist?goal=${entry.goalId}`}>{entry.goalName}</Link>
                    : <span className="block text-xs text-muted">{entry.goalName}</span>)}{entry.note && <span className="block text-xs text-muted">{entry.note}</span>}</td>
                  {[deposit, withdrawal, balance, reserved, available].map((value, index) => <td key={index} className="px-3 py-3">{value || index > 1 ? money(value / 100) : "—"}</td>)}
                </tr>)}
              </tbody>
            </table>
          </div> : <p className="mt-4 text-sm text-muted">{t("No transactions yet.", "এখনো কোনো লেনদেন নেই।")}</p>}
        </section>
      </>}
      <p role="status" className="text-sm text-spruce">{message}</p>
    </div>
  );
}
