import { useState, type FormEvent } from "react";
import { ArrowRight, CalendarClock, Check, CirclePlus, Target, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { amountToPaise, ledgerFor, ledgerLimit, transactionLimit, type SavingsAccount, type Transaction } from "./accounts";
import { calendarDate, contributionsFor, remainingFor, statusOf, type HobbyItem, type Language } from "./planner";

type Props = {
  items: HobbyItem[];
  accounts: SavingsAccount[];
  onDeposit: (accountId: string, entry: Transaction) => boolean;
  language: Language;
  money: (amount: number) => string;
  onAdd: () => void;
  purchaseGap: (item: HobbyItem) => number;
  onPurchase: (id: number) => void;
  onSavings: (id: number) => void;
};

export default function Overview({ items, accounts, onDeposit, language, money, purchaseGap, onPurchase, onAdd, onSavings }: Props) {
  const t = (en: string, bn: string) => language === "bn" ? bn : en;
  const [depositOpen, setDepositOpen] = useState(false);
  const [depositError, setDepositError] = useState("");
  const [depositNotice, setDepositNotice] = useState("");
  const accountRows = accounts.map((account) => ({ account, ledger: ledgerFor(account) }));
  const balance = accountRows.reduce((sum, { ledger }) => sum + ledger.balance, 0);
  const available = accountRows.reduce((sum, { ledger }) => sum + ledger.available, 0);
  const depositAccounts = accountRows.filter(({ account, ledger }) =>
    account.archived !== true && account.transactions.length < transactionLimit && ledger.balance < ledgerLimit);

  function deposit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const selected = depositAccounts.find(({ account }) => account.id === data.get("account"));
    const paise = amountToPaise(String(data.get("amount") ?? ""));
    setDepositNotice("");
    if (!selected || !paise || paise > ledgerLimit - selected.ledger.balance) {
      setDepositError(t("Enter a valid deposit amount within the account limit.", "অ্যাকাউন্টের সীমার মধ্যে বৈধ জমার পরিমাণ লিখুন।"));
      return;
    }
    if (!onDeposit(selected.account.id, {
      id: crypto.randomUUID(), kind: "deposit", paise, date: calendarDate(),
      note: String(data.get("note") ?? "").trim(),
    })) {
      setDepositError(t("Could not save this deposit. Reload and try again.", "সংরক্ষণ করা যায়নি। পৃষ্ঠা রিলোড করে আবার চেষ্টা করুন।"));
      return;
    }
    event.currentTarget.reset();
    setDepositError("");
    setDepositNotice(t(`${money(paise / 100)} deposited into ${selected.account.name}.`, `${selected.account.name} অ্যাকাউন্টে ${money(paise / 100)} জমা হয়েছে।`));
  }

  const active = items.filter((item) => statusOf(item) === "active");
  const saved = active.reduce((total, item) => total + item.saved, 0);
  const target = active.reduce((total, item) => total + item.price, 0);
  const remaining = active.reduce((total, item) => total + remainingFor(item), 0);
  const progress = target > 0 ? Math.round(((target - remaining) / target) * 100) : 0;
  const ready = active.filter((item) => purchaseGap(item) === 0);
  const purchases = accounts.flatMap((account) => account.transactions
    .filter((entry) => entry.kind === "purchase")
    .map((entry) => ({ ...entry, accountName: account.name })))
    .reverse().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const today = calendarDate();
  const reminders = active.filter((item) => item.reminder && remainingFor(item) > 0)
    .sort((left, right) => (left.reminder?.due ?? "").localeCompare(right.reminder?.due ?? ""));
  const activity = items.flatMap((item) => contributionsFor(item)
    .filter((entry) => entry.date)
    .map((entry) => ({ ...entry, item })))
    .reverse()
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 4);
  const stats = [
    { label: t("Active goals", "সক্রিয় লক্ষ্য"), value: active.length, Icon: Target, color: "lilac" },
    { label: t("Still to save", "আরও জমাতে হবে"), value: money(remaining), Icon: Wallet, color: "amber" },
    { label: t("Ready to buy", "কেনার জন্য প্রস্তুত"), value: ready.length, Icon: Check, color: "mint" },
    { label: t("Reminders due", "বাকি অনুস্মারক"), value: reminders.filter((item) => (item.reminder?.due ?? "") <= today).length, Icon: CalendarClock, color: "blue" },
  ];

  return (
    <div className="space-y-6">
      <section className="dashboard-hero">
        <div className="relative z-10 min-w-0">
          <h1 className="text-sm font-semibold text-[#ddd3fb]">{t("Savings overview", "সঞ্চয়ের সারসংক্ষেপ")}</h1>
          <p className="mt-4 break-words text-4xl font-semibold tracking-tight sm:text-5xl">{money(saved)}</p>
          <p className="mt-2 text-sm text-[#cbc3e0]">{t("Saved across active goals", "সক্রিয় লক্ষ্যগুলোর মোট সঞ্চয়")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button className="dashboard-action" onClick={onAdd}><CirclePlus size={17} />{t("Add wishlist item", "নতুন আইটেম যোগ")}</button>
            {items.length || accounts.length ? (
              <Link className="dashboard-secondary" to="/planner">{t("Plan my budget", "বাজেট পরিকল্পনা")}<ArrowRight size={16} /></Link>
            ) : (
              <Link className="dashboard-secondary" to="/accounts">{t("Add your first deposit", "প্রথম জমা যোগ করুন")}<ArrowRight size={16} /></Link>
            )}
          </div>
        </div>
        <div className="dashboard-progress">
          <div className="dashboard-ring" style={{ backgroundImage: `conic-gradient(#b7f4dc ${progress}%, #ffffff26 0)` }}>
            <div className="dashboard-ring-center"><strong>{progress}%</strong><span>{t("Funded", "সঞ্চিত")}</span></div>
          </div>
          <span className="text-center text-xs text-[#ddd3ef]">{t("Total target", "মোট লক্ষ্য")} <strong>{money(target)}</strong></span>
        </div>
      </section>

      <section className="panel rounded-2xl p-5 sm:p-6" aria-labelledby="deposit-balance">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="deposit-balance" className="text-sm font-semibold text-[#acafc3]">{t("Savings account balance", "সঞ্চয় অ্যাকাউন্টের ব্যালেন্স")}</h2>
            <p className="mt-2 break-words text-3xl font-semibold tracking-tight">{money(balance / 100)}</p>
            <p className="mt-1 text-sm text-[#acafc3]">{t("Reserved", "বরাদ্দ")} <strong>{money((balance - available) / 100)}</strong></p>
            <p className="mt-1 text-sm text-[#acafc3]">{t("Available to allocate", "বরাদ্দের জন্য উপলব্ধ")} <strong>{money(available / 100)}</strong></p>
          </div>
          {depositAccounts.length > 0 ? (
            <button className="dashboard-action" aria-expanded={depositOpen} aria-controls="overview-deposit"
              onClick={() => { setDepositOpen((open) => !open); setDepositError(""); }}>
              <CirclePlus size={17} />{depositOpen ? t("Close deposit form", "জমার ফর্ম বন্ধ করুন") : t("Add deposit", "জমা যোগ করুন")}
            </button>
          ) : (
            <Link className="planner-button" to="/accounts">{accounts.length ? t("Manage accounts", "অ্যাকাউন্ট পরিচালনা করুন") : t("Create an account", "অ্যাকাউন্ট তৈরি করুন")}</Link>
          )}
        </div>
        <div id="overview-deposit" hidden={!depositOpen || !depositAccounts.length}>
          {depositOpen && depositAccounts.length > 0 && (
            <form className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto]" onSubmit={deposit}>
              <div className="min-w-0 text-sm">
                <label htmlFor="overview-deposit-account">{t("Account", "অ্যাকাউন্ট")}</label>
                <select id="overview-deposit-account" className="planner-input" name="account" required>
                  {depositAccounts.map(({ account }) => <option value={account.id} key={account.id}>{account.name}</option>)}
                </select>
              </div>
              <label className="min-w-0 text-sm">{t("Deposit amount (INR)", "জমার পরিমাণ (INR)")}
                <input className="planner-input" name="amount" type="number" min="0.01" max={ledgerLimit / 100} step="0.01" required />
              </label>
              <label className="min-w-0 text-sm">{t("Description (optional)", "বিবরণ (ঐচ্ছিক)")}
                <input className="planner-input" name="note" maxLength={280} />
              </label>
              <button className="dashboard-action self-end" type="submit">{t("Save deposit", "জমা সংরক্ষণ করুন")}</button>
            </form>
          )}
        </div>
        {depositError && <p role="alert" className="mt-3 text-sm text-rose-200">{depositError}</p>}
        {depositNotice && <p role="status" className="mt-3 break-words text-sm text-emerald-200">{depositNotice}</p>}
      </section>

      <section aria-label={t("Goal metrics", "লক্ষ্যের পরিসংখ্যান")} className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({ label, value, Icon, color }) => (
          <div key={label} className="panel rounded-2xl p-4 sm:p-5">
            <span className={`dashboard-icon dashboard-icon--${color}`}><Icon size={18} /></span>
            <p className="mt-4 break-words text-xl font-semibold tracking-tight sm:text-2xl">{value}</p>
            <p className="mt-1 text-xs text-[#acafc3] sm:text-sm">{label}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel rounded-2xl p-5">
          <h2 className="text-lg font-semibold">{t("You can buy now", "এখন কিনতে পারবেন")}</h2>
          {!ready.length && <p className="mt-3 text-sm text-[#acafc3]">{t("Fund a savings account to see which active goals you can afford.", "কোন পণ্য কিনতে পারবেন জানতে সঞ্চয় অ্যাকাউন্টে টাকা যোগ করুন।")}</p>}
          <ul className="mt-2 divide-y divide-white/10">
            {ready.map((item) => <li className="flex flex-wrap items-center justify-between gap-2 py-3" key={item.id}>
              <Link className="dashboard-link" to={`/wishlist?goal=${item.id}`}>{item.name}</Link>
              <button className="planner-button" onClick={() => onPurchase(item.id)}>{t("Mark as purchased", "কেনা সম্পন্ন করুন")}</button>
            </li>)}
          </ul>
        </section>
        <section className="panel rounded-2xl p-5">
          <h2 className="text-lg font-semibold">{t("Recent purchases", "সাম্প্রতিক কেনাকাটা")}</h2>
          {!purchases.length && <p className="mt-3 text-sm text-[#acafc3]">{t("No purchases recorded yet.", "এখনো কোনো কেনাকাটা নথিভুক্ত হয়নি।")}</p>}
          <ul className="mt-2 divide-y divide-white/10">
            {purchases.map((entry) => <li key={entry.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
              <div><p>{entry.goalName}</p><p className="text-xs text-[#acafc3]">{entry.accountName} · {entry.date}</p></div>
              <strong>{money(entry.paise / 100)}</strong>
            </li>)}
          </ul>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <section className="panel rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t("Active goals", "সক্রিয় লক্ষ্য")}</h2>
            <Link className="dashboard-link" to="/wishlist">{t("Open wishlist", "উইশলিস্ট খুলুন")}<ArrowRight size={15} /></Link>
          </div>
          {active.length === 0 && <p className="mt-5 text-sm text-[#acafc3]">{t("Add a wishlist item to start tracking a goal.", "লক্ষ্য শুরু করতে উইশলিস্টে আইটেম যোগ করুন।")}</p>}
          <ul className="mt-3 divide-y divide-white/10">
            {active.slice(0, 4).map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-4">
                <span aria-hidden="true" className="dashboard-icon dashboard-icon--lilac">{item.emoji}</span>
                <div className="min-w-0 flex-1">
                  <Link className="dashboard-link block truncate" to={`/wishlist?goal=${item.id}`}>{item.name}</Link>
                  <progress className="dashboard-goal-progress mt-2" value={Math.min(item.saved, item.price)} max={item.price}
                    aria-label={`${item.name} ${t("funding progress", "সঞ্চয়ের অগ্রগতি")}`} />
                </div>
                <button className="dashboard-link shrink-0" onClick={() => onSavings(item.id)}
                  aria-label={`${t("Add savings for", "সঞ্চয় যোগ করুন")}: ${item.name}`}><CirclePlus size={19} /></button>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t("Recent savings", "সাম্প্রতিক সঞ্চয়")}</h2>
            <Link className="dashboard-link" to="/savings">{t("View savings", "সঞ্চয় দেখুন")}<ArrowRight size={15} /></Link>
          </div>
          {activity.length === 0 && <p className="mt-5 text-sm text-[#acafc3]">{t("Recorded contributions will appear here.", "যোগ করা সঞ্চয় এখানে দেখা যাবে।")}</p>}
          <ul className="mt-3 divide-y divide-white/10">
            {activity.map((entry) => (
              <li key={`${entry.item.id}-${entry.id}`} className="flex items-center gap-3 py-4">
                <span aria-hidden="true" className="dashboard-icon dashboard-icon--mint"><Wallet size={16} /></span>
                <div className="min-w-0 flex-1">
                  <Link className="dashboard-link block truncate" to={`/savings?goal=${entry.item.id}`}>{entry.item.name}</Link>
                  <time className="text-xs text-[#acafc3]" dateTime={entry.date}>{entry.date}</time>
                </div>
                <strong className="break-all text-right text-sm text-emerald-200">+{money(entry.amount)}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
