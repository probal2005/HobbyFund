import { useEffect, useRef, useState, type FormEvent } from "react";
import { purchaseCapacity, type SavingsAccount } from "./accounts";
import { type HobbyItem } from "./planner";

export default function CompletePurchase({ goal, due, accounts, money, bn, onComplete, onClose }: {
  goal: HobbyItem;
  due: number;
  accounts: SavingsAccount[];
  money: (value: number) => string;
  bn: boolean;
  onComplete: (accountId: string) => boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState(false);
  const t = (en: string, bengali: string) => bn ? bengali : en;
  const eligible = accounts.filter((account) => !account.archived && purchaseCapacity(account, goal.id) >= due);

  useEffect(() => { dialog.current?.showModal(); }, []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = String(new FormData(event.currentTarget).get("account") ?? "");
    if (onComplete(id)) dialog.current?.close();
    else setError(true);
  }

  return <dialog ref={dialog} onClose={onClose} aria-labelledby="purchase-title"
    className="panel m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl p-6 text-white backdrop:bg-black/70">
    <h2 id="purchase-title" className="text-xl font-semibold">{t("Mark as purchased", "কেনা সম্পন্ন করুন")}</h2>
    <p className="my-3 break-words text-sm">{goal.name} · {money(due / 100)}</p>
    <form onSubmit={submit} className="space-y-3">
      {due > 0 && <label className="block text-sm">{t("Pay from account", "যে অ্যাকাউন্ট থেকে খরচ")}
        <select className="planner-input" name="account" required>
          {eligible.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
        </select>
      </label>}
      {due > 0 && eligible.length === 0 && <p className="text-sm text-rose-200">{t("No single account has enough available funds for this purchase.", "কোনো একটি অ্যাকাউন্টে এই কেনাকাটার জন্য যথেষ্ট টাকা নেই।")}</p>}
      {error && <p role="alert" className="text-sm text-rose-200">{t("Could not save the purchase. Check your balance or reload and try again.", "কেনাকাটা সংরক্ষণ করা যায়নি। ব্যালেন্স দেখুন বা পৃষ্ঠা রিলোড করে আবার চেষ্টা করুন।")}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="planner-button" onClick={() => dialog.current?.close()}>{t("Cancel", "বাতিল")}</button>
        <button className="dashboard-action" disabled={due > 0 && eligible.length === 0}>{t("Confirm purchase", "কেনাকাটা নিশ্চিত করুন")}</button>
      </div>
    </form>
  </dialog>;
}
