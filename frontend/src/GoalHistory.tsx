import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { calendarDate, cents, contributionsFor, maxAmount, validAmount, withContributions, type Entry, type HobbyItem } from "./planner";

type Props = {
  item: HobbyItem;
  bengali: boolean;
  initialMode: "savings" | "prices";
  accountFunding?: { reserved: number; spent: number };
  money: (value: number) => string;
  onUpdate: (update: (goal: HobbyItem) => HobbyItem) => void;
  onClose: () => void;
};

export default function GoalHistory({ item, bengali, initialMode, accountFunding, money, onUpdate, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState(initialMode);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(calendarDate);
  const [note, setNote] = useState("");
  const [error, setError] = useState(false);
  const t = (en: string, bn: string) => bengali ? bn : en;
  const savings = mode === "savings";
  const entries = savings ? contributionsFor(item) : item.prices ?? [];
  const sorted = [...entries].reverse().sort((left, right) => right.date.localeCompare(left.date));
  const priceDifference = sorted.length > 1 ? (cents(sorted[0].amount) - cents(sorted[1].amount)) / 100 : null;

  useEffect(() => { dialog.current?.showModal(); }, []);

  function reset() {
    setEditing(null);
    setAmount("");
    setDate(calendarDate());
    setNote("");
    setError(false);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountValue = Number(amount);
    if (!validAmount(amountValue, 0.01)) return;
    const total = cents(item.saved) - cents(editing?.amount ?? 0) + cents(amountValue);
    if (savings && total > cents(maxAmount)) {
      setError(true);
      return;
    }
    const entry = { id: editing?.id ?? crypto.randomUUID(), amount: amountValue, date, note: note.trim() };
    updateEntries((current) => editing ? current.map((row) => row.id === editing.id ? entry : row) : [...current, entry]);
    reset();
  }

  function updateEntries(update: (current: Entry[]) => Entry[]) {
    onUpdate((goal) => savings
      ? withContributions(goal, update(contributionsFor(goal)))
      : { ...goal, prices: update(goal.prices ?? []) });
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="history-title" className="panel m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl p-6 text-white backdrop:bg-black/70">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 id="history-title" className="text-xl font-semibold">{item.name}</h2>
        <button className="planner-button" onClick={() => dialog.current?.close()}>{t("Close", "বন্ধ করুন")}</button>
      </div>
      <div className="mb-4 flex gap-2">
        <button className="planner-button" aria-pressed={savings} onClick={() => { setMode("savings"); reset(); }}>{t("Savings history", "সঞ্চয়ের ইতিহাস")}</button>
        <button className="planner-button" aria-pressed={!savings} onClick={() => { setMode("prices"); reset(); }}>{t("Price history", "মূল্যের ইতিহাস")}</button>
      </div>
      {savings && accountFunding && (accountFunding.reserved > 0 || accountFunding.spent > 0) && (
        <div className="mb-4 rounded-lg bg-white/5 p-3 text-sm">
          <p>{t("Reserved from accounts", "অ্যাকাউন্ট থেকে বরাদ্দ")} <strong>{money(accountFunding.reserved / 100)}</strong></p>
          <p>{t("Spent from accounts", "অ্যাকাউন্ট থেকে ব্যয়")} <strong>{money(accountFunding.spent / 100)}</strong></p>
          <Link to={`/accounts?goal=${item.id}`} className="dashboard-link mt-2" onClick={onClose}>{t("Manage account allocations", "অ্যাকাউন্টের বরাদ্দ পরিচালনা করুন")}</Link>
        </div>
      )}
      {priceDifference !== null && !savings && <p className="mb-4 text-sm text-violet-200">{t("Latest price change", "সর্বশেষ মূল্য পরিবর্তন")} {priceDifference > 0 ? "+" : ""}{money(priceDifference)}</p>}
      {!savings && sorted[0] && sorted[0].amount !== item.price && (
        <button className="planner-button mb-4" onClick={() => {
          if (window.confirm(t("Update the goal to the latest observed price?", "সর্বশেষ দাম দিয়ে লক্ষ্য বদলাবেন?"))) {
            onUpdate((goal) => ({ ...goal, price: sorted[0].amount }));
          }
        }}>{t("Use latest price as target", "সর্বশেষ দাম লক্ষ্য করুন")}</button>
      )}
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <label>{savings ? t("Contribution amount", "সঞ্চয়ের পরিমাণ") : t("Observed price", "দেখা দাম")}
          <input className="planner-input" required type="number" min="0.01" max={maxAmount} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
        </label>
        <label>{t("Date", "তারিখ")}
          <input className="planner-input" required type="date" max={calendarDate()} value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <label className="sm:col-span-2">{t("Note (optional)", "নোট (ঐচ্ছিক)")}
          <input className="planner-input" maxLength={280} value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
        {error && <p role="alert" className="sm:col-span-2">{t("The total exceeds the supported amount.", "মোট সঞ্চয় অনুমোদিত সীমা ছাড়িয়েছে।")}</p>}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button className="planner-button planner-primary" type="submit">{editing ? t("Save entry", "পরিবর্তন সংরক্ষণ") : savings ? t("Record contribution", "সঞ্চয় যোগ করুন") : t("Record price", "দাম যোগ করুন")}</button>
          {editing && <button type="button" className="planner-button" onClick={reset}>{t("Cancel edit", "সম্পাদনা বাতিল")}</button>}
        </div>
      </form>
      <ul className="mt-5 divide-y divide-white/10">
        {sorted.map((entry) => (
          <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0 break-words">
              <p>{money(entry.amount)} <span className="text-sm text-[#aeb0c4]">{entry.date || t("Opening balance", "প্রারম্ভিক সঞ্চয়")}</span></p>
              {entry.note && <p className="text-sm text-[#aeb0c4]">{entry.note}</p>}
            </div>
            <div className="flex gap-2">
              <button className="planner-button" onClick={() => { setEditing(entry); setAmount(String(entry.amount)); setDate(entry.date || calendarDate()); setNote(entry.note); }}>{t("Edit entry", "এন্ট্রি সম্পাদনা")}</button>
              <button className="planner-button" onClick={() => {
                if (window.confirm(t("Delete this entry?", "এন্ট্রিটি মুছে ফেলবেন?"))) {
                  updateEntries((current) => current.filter(({ id }) => id !== entry.id));
                  reset();
                }
              }}>{t("Delete entry", "এন্ট্রি মুছুন")}</button>
            </div>
          </li>
        ))}
      </ul>
      {entries.length === 0 && <p className="mt-4 text-sm text-[#aeb0c4]">{t("No entries yet.", "এখনো কোনো এন্ট্রি নেই।")}</p>}
    </dialog>
  );
}
