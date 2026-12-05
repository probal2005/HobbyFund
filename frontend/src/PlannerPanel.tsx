import { Link } from "react-router-dom";
import { useState, type ChangeEvent } from "react";
import { CalendarClock, Download, Upload, Wallet } from "lucide-react";
import { addDays, calendarDate, cents, maxAmount, nextReminder, parseWorkspace, remainingFor, statusOf, validAmount, weeklyNeed, type HobbyItem, type Workspace } from "./planner";

type PlannerProps = {
  workspace: Workspace;
  money: (value: number) => string;
  onBudget: (budget: number) => void;
  onChangeGoal: (id: number, update: (goal: HobbyItem) => HobbyItem) => void;
};

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function calendarText(goal: HobbyItem) {
  const reminder = goal.reminder;
  if (!reminder) return "";
  const name = goal.name.replace(/[\\;,]/g, "\\$&").replace(/[\r\n]/g, " ");
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//HobbyFund//Savings Reminder//EN", "BEGIN:VEVENT",
    `UID:${crypto.randomUUID()}@hobbyfund.vercel.app`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${reminder.due.replaceAll("-", "")}`,
    `RRULE:FREQ=${reminder.cadence.toUpperCase()}`, `SUMMARY:HobbyFund savings - ${name}`,
    "BEGIN:VALARM", "TRIGGER:-PT12H", "ACTION:DISPLAY", "DESCRIPTION:HobbyFund savings reminder",
    "END:VALARM", "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}

export default function PlannerPanel({ workspace, money, onBudget, onChangeGoal }: PlannerProps) {
  const { items, language, budget } = workspace;
  const t = (en: string, bn: string) => language === "bn" ? bn : en;
  const today = calendarDate();
  const active = items.filter((item) => statusOf(item) === "active" && remainingFor(item) > 0);
  const weekly = active.reduce((sum, item) => sum + cents(weeklyNeed(item, today) ?? 0), 0) / 100;
  const allocated = active.reduce((sum, item) => sum + cents(item.allocation ?? 0), 0) / 100;
  const balance = (cents(budget) - cents(allocated)) / 100;

  return (
    <div className="panel rounded-2xl p-5">
      <h2 className="flex items-center gap-2 font-semibold"><Wallet size={18} className="text-violet-300" />{t("Monthly hobby budget", "মাসিক শখের বাজেট")}</h2>
      <form className="mt-4 flex max-w-md flex-wrap items-end gap-2" onSubmit={(event) => {
        event.preventDefault();
        const value = Number(new FormData(event.currentTarget).get("budget"));
        if (validAmount(value)) onBudget(value);
      }}>
        <label className="min-w-32 flex-1 text-sm">{t("Budget (INR)", "বাজেট (INR)")}
          <input key={budget} name="budget" className="planner-input" type="number" min="0" max={maxAmount} step="0.01" defaultValue={budget} required />
        </label>
        <button className="planner-button planner-primary" type="submit">{t("Save budget", "বাজেট সংরক্ষণ")}</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <p>{t("Allocated", "বরাদ্দ")} <strong>{money(allocated)}</strong></p>
        <p className={balance < 0 ? "text-rose-300" : "text-emerald-300"}>{balance < 0 ? t("Over budget", "বাজেটের অতিরিক্ত") : t("Unallocated", "অবরাদ্দ")} <strong>{money(Math.abs(balance))}</strong></p>
        <p>{t("Needed this week", "এই সপ্তাহে প্রয়োজন")} <strong>{money(weekly)}</strong></p>
      </div>
      {active.length > 0 && <ul className="mt-4 space-y-2 text-sm">
        {active.map((item) => {
          const weeks = weeklyNeed(item, today);
          const allocation = item.allocation ?? 0;
          const months = allocation > 0 ? Math.ceil(cents(remainingFor(item)) / cents(allocation)) : null;
          return (
            <li key={item.id} className="flex flex-wrap justify-between gap-x-3 rounded-lg bg-white/5 p-2">
              <Link className="dashboard-link min-w-0 break-words" to={`/wishlist?goal=${item.id}`}>{item.name}</Link>
              <span className="text-[#c0c1d6]">
                {money(allocation)} {t("/ month", "/ মাস")}
                {months !== null && ` · ${months} ${t("months to fund", "মাস লাগবে")}`}
                {weeks !== null && ` · ${money(weeks)} ${t("needed / week", "প্রয়োজন / সপ্তাহ")}`}
                {item.targetDate && weeks === null && ` · ${t("Target date reached", "লক্ষ্যের তারিখ এসে গেছে")}`}
              </span>
              <form className="flex w-full items-end gap-2" onSubmit={(event) => {
                event.preventDefault();
                const value = Number(new FormData(event.currentTarget).get("allocation"));
                if (validAmount(value)) onChangeGoal(item.id, (goal) => ({ ...goal, allocation: value }));
              }}>
                <label className="min-w-0 flex-1 text-xs">{t("Monthly allocation", "মাসিক বরাদ্দ")}
                  <input key={allocation} name="allocation" className="planner-input" type="number" min="0" max={maxAmount} step="0.01" defaultValue={allocation} required />
                </label>
                <button className="planner-button" type="submit">{t("Set", "সেট করুন")}</button>
              </form>
            </li>
          );
        })}
      </ul>}
    </div>
  );
}

export function ReminderPanel({ workspace, onChangeGoal }: Pick<PlannerProps, "workspace" | "onChangeGoal">) {
  const { items, language } = workspace;
  const t = (en: string, bn: string) => language === "bn" ? bn : en;
  const today = calendarDate();
  const reminders = items.filter((item) => item.reminder && statusOf(item) === "active" && remainingFor(item) > 0);
  const due = reminders.filter((item) => item.reminder && item.reminder.due <= today);

  return (
    <div className="panel rounded-2xl p-5">
      <h2 className="flex items-center gap-2 font-semibold"><CalendarClock size={18} className="text-violet-300" />{t("Savings reminders", "সঞ্চয়ের অনুস্মারক")}</h2>
      <p className="mt-2 text-sm text-[#aeb0c4]">{t("Set a reminder in a goal. Download its calendar event for alerts outside HobbyFund.", "লক্ষ্যে অনুস্মারক সেট করুন। HobbyFund-এর বাইরে সতর্কতার জন্য ক্যালেন্ডার ইভেন্ট নামান।")}</p>
      {reminders.length === 0 && <p className="mt-6 text-sm text-[#aeb0c4]">{t("No active reminders.", "কোনো সক্রিয় অনুস্মারক নেই।")}{" "}
        <Link className="dashboard-link" to="/wishlist">{t("Open wishlist", "উইশলিস্ট খুলুন")}</Link></p>}
      <ul className="mt-3 space-y-2">
        {reminders.map((item) => (
          <li key={item.id} className="rounded-lg bg-white/5 p-3">
            <p className="text-sm font-medium break-words"><Link className="dashboard-link" to={`/wishlist?goal=${item.id}`}>{item.name}</Link> <span className="text-violet-200">{due.includes(item) ? t("· Due now", "· এখন প্রযোজ্য") : `· ${item.reminder?.due}`}</span></p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button className="planner-button" onClick={() => onChangeGoal(item.id, (goal) => goal.reminder ? {
                ...goal, reminder: { ...goal.reminder, due: nextReminder(today, goal.reminder.cadence) },
              } : goal)}>{t("Mark done", "সম্পন্ন করুন")}</button>
              <button className="planner-button" onClick={() => onChangeGoal(item.id, (goal) => goal.reminder ? {
                ...goal, reminder: { ...goal.reminder, due: addDays(today, 1) },
              } : goal)}>{t("Snooze a day", "এক দিন পিছিয়ে দিন")}</button>
              <button className="planner-button" onClick={() => downloadFile("hobbyfund-reminder.ics", calendarText(item), "text/calendar")}>{t("Calendar", "ক্যালেন্ডার")}</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BackupPanel({ workspace, onRestore }: { workspace: Workspace; onRestore: (workspace: Workspace) => void }) {
  const [notice, setNotice] = useState("");
  const t = (en: string, bn: string) => workspace.language === "bn" ? bn : en;
  const today = calendarDate();

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > 4 * 1024 * 1024) throw new Error("Backup too large");
      const restored = parseWorkspace(JSON.parse(await file.text()));
      if (!window.confirm(t("Replace the current workspace with this backup?", "বর্তমান তথ্য ব্যাকআপ দিয়ে বদলাবেন?"))) return;
      onRestore(restored);
      setNotice(t("Backup restored.", "ব্যাকআপ ফিরিয়ে আনা হয়েছে।"));
    } catch {
      setNotice(t("This file is not a valid HobbyFund backup.", "এই ফাইলটি বৈধ HobbyFund ব্যাকআপ নয়।"));
    }
  }

  return (
    <section className="panel space-y-4 rounded-2xl p-5">
      <h2 className="text-lg font-semibold">{t("Workspace backups", "কর্মক্ষেত্রের ব্যাকআপ")}</h2>
      <p className="text-sm text-[#aeb0c4]">{t("Export your browser data or restore a saved copy.", "ব্রাউজারের তথ্য নামান অথবা সংরক্ষিত কপি ফিরিয়ে আনুন।")}</p>
        <div className="flex flex-wrap gap-2">
          <button className="planner-button" onClick={() => downloadFile(`hobbyfund-${today}.json`, JSON.stringify(workspace, null, 2), "application/json")}><Download size={16} />{t("Export backup", "ব্যাকআপ নামান")}</button>
          <label className="planner-button relative cursor-pointer focus-within:outline-2 focus-within:outline-violet-400"><Upload size={16} />{t("Restore backup", "ব্যাকআপ ফিরিয়ে আনুন")}
            <input type="file" className="sr-only" accept=".json,application/json" onChange={restore} />
          </label>
        </div>
      <p role="status" className={notice ? "text-sm text-violet-200" : "sr-only"}>{notice}</p>
    </section>
  );
}
