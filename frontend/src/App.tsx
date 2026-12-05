import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Clock3,
  ExternalLink,
  Gift,
  Heart,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  Sparkles,
  Target,
  Wallet,
  X,
} from "lucide-react";

import GoalHistory from "./GoalHistory";
import CloudSync from "./CloudSync";
import PlannerPanel from "./PlannerPanel";
import { calendarDate, cadences, nextReminder, parseWorkspace, priorities, safeLink, statusOf, statuses, weeklyNeed, type Cadence, type GoalStatus, type HobbyItem, type Language, type Workspace } from "./planner";

const initialItems: HobbyItem[] = [
  {
    id: 1,
    name: "Sony Alpha Camera",
    category: "Photography",
    emoji: "📷",
    price: 32000,
    saved: 18500,
    priority: "High",
    link: "",
    tint: "from-indigo-500/20 to-violet-500/5",
  },
  {
    id: 2,
    name: "Acoustic Guitar",
    category: "Music",
    emoji: "🎸",
    price: 8500,
    saved: 6200,
    priority: "Medium",
    link: "",
    tint: "from-orange-500/20 to-amber-500/5",
  },
  {
    id: 3,
    name: "Gaming Headset",
    category: "Gaming",
    emoji: "🎧",
    price: 4500,
    saved: 4500,
    priority: "High",
    link: "",
    tint: "from-cyan-500/20 to-blue-500/5",
  },
];

const copy = {
  en: {
    overview: "Overview",
    hobbies: "My hobbies",
    wishlist: "Wishlist",
    savings: "Savings & goals",
    analytics: "Analytics",
    settings: "Settings",
    welcome: "Your dreams deserve a plan.",
    subtitle: "Small savings today. Your favourite things tomorrow.",
    totalSaved: "Total savings",
    goals: "Active goals",
    ready: "Ready to buy",
    remaining: "Still to save",
    collection: "Your collection",
    allItems: "All wishlist items",
    seeAll: "View all",
    addItem: "Add wishlist item",
    progress: "SAVINGS PROGRESS",
    left: "left to reach your goal",
    readyLabel: "Goal reached",
    target: "Target price",
    priority: "Priority",
    high: "High",
    medium: "Medium",
    low: "Low",
    activity: "Recent activity",
    activityText: "Your journey starts here",
    activityHint: "Record a saving to see it in your activity.",
    monthGoal: "Wishlist savings",
    monthCaption: "Progress across your wishlist",
    available: "Available to allocate",
    connected: "API connection",
    checking: "Checking API…",
    online: "Connected",
    offline: "Offline",
    search: "Search wishlist…",
    addTitle: "Add a wishlist item",
    itemName: "Item name",
    itemPrice: "Target price",
    category: "Category",
    cancel: "Cancel",
    add: "Add item",
    noResults: "No wishlist items found.",
    preview: "Demo data · Not yet saved to your account",
    currency: "Currency",
  },
  bn: {
    overview: "ওভারভিউ",
    hobbies: "আমার শখ",
    wishlist: "উইশলিস্ট",
    savings: "সঞ্চয় ও লক্ষ্য",
    analytics: "বিশ্লেষণ",
    settings: "সেটিংস",
    welcome: "তোমার স্বপ্নেরও একটি পরিকল্পনা থাকা উচিত।",
    subtitle: "আজকের ছোট সঞ্চয়, আগামীকালের প্রিয় জিনিস।",
    totalSaved: "মোট সঞ্চয়",
    goals: "সক্রিয় লক্ষ্য",
    ready: "কেনার জন্য প্রস্তুত",
    remaining: "আরও জমাতে হবে",
    collection: "তোমার সংগ্রহ",
    allItems: "উইশলিস্টের সব জিনিস",
    seeAll: "সব দেখো",
    addItem: "নতুন আইটেম যোগ",
    progress: "সঞ্চয়ের অগ্রগতি",
    left: "লক্ষ্য পূরণে বাকি",
    readyLabel: "লক্ষ্য পূরণ হয়েছে",
    target: "লক্ষ্যমূল্য",
    priority: "অগ্রাধিকার",
    high: "উচ্চ",
    medium: "মাঝারি",
    low: "কম",
    activity: "সাম্প্রতিক কার্যকলাপ",
    activityText: "তোমার যাত্রা এখানেই শুরু",
    activityHint: "সঞ্চয় যোগ করলে এখানে তার বিবরণ দেখাবে।",
    monthGoal: "উইশলিস্ট সঞ্চয়",
    monthCaption: "তোমার ব্যক্তিগত সঞ্চয়ের পরিকল্পনা",
    available: "বরাদ্দ করা যায়",
    connected: "API সংযোগ",
    checking: "API পরীক্ষা হচ্ছে…",
    online: "সংযুক্ত",
    offline: "সংযুক্ত নয়",
    search: "উইশলিস্ট খুঁজুন…",
    addTitle: "উইশলিস্টে আইটেম যোগ",
    itemName: "আইটেমের নাম",
    itemPrice: "লক্ষ্যমূল্য",
    category: "বিভাগ",
    cancel: "বাতিল",
    add: "আইটেম যোগ",
    noResults: "কোনো আইটেম পাওয়া যায়নি।",
    preview: "ডেমো ডেটা · এখনো অ্যাকাউন্টে সংরক্ষিত নয়",
    currency: "মুদ্রা",
  },
} satisfies Record<Language, Record<string, string>>;

const categoryNames: Record<string, string> = {
  Photography: "ফটোগ্রাফি",
  Music: "সংগীত",
  Gaming: "গেমিং",
  Technology: "প্রযুক্তি",
  Other: "অন্যান্য",
};

const storageKey = "hobbyfund-v1";

function readWorkspace(): Workspace {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) return parseWorkspace(JSON.parse(saved));
  } catch {
    // Keep the dashboard usable when storage is unavailable or unreadable.
  }
  return { items: initialItems, language: "en", budget: 0 };
}

const statusNames = {
  active: ["Active", "সক্রিয়"],
  paused: ["Paused", "স্থগিত"],
  purchased: ["Purchased", "কেনা হয়েছে"],
  archived: ["Archived", "সংরক্ষিত"],
} as const;

function App() {
  const [workspace] = useState(readWorkspace);
  const [language, setLanguage] = useState(workspace.language);
  const [items, setItems] = useState(workspace.items);
  const currency = "INR";
  const [editing, setEditing] = useState<HobbyItem | null>(null);
  const [budget, setBudget] = useState(workspace.budget);
  const [filter, setFilter] = useState<GoalStatus>("active");
  const [history, setHistory] = useState<{ id: number; mode: "savings" | "prices" } | null>(null);
  const [targetDate, setTargetDate] = useState("");
  const [allocation, setAllocation] = useState("0");
  const [priority, setPriority] = useState<HobbyItem["priority"]>("Medium");
  const [goalStatus, setGoalStatus] = useState<GoalStatus>("active");
  const [cadence, setCadence] = useState<Cadence>("off");
  const [newLink, setNewLink] = useState("");
  const [storageError, setStorageError] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newCategory, setNewCategory] = useState("Photography");
  const t = copy[language];
  const bn = language === "bn";

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ items, language, budget }));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [items, language, budget]);

  useEffect(() => {
    if (showAdd) dialog.current?.showModal();
  }, [showAdd]);

  function openForm(item: HobbyItem | null = null) {
    setEditing(item);
    setNewName(item?.name ?? "");
    setNewPrice(item ? String(item.price) : "");
    setTargetDate(item?.targetDate ?? "");
    setAllocation(String(item?.allocation ?? 0));
    setPriority(item?.priority ?? "Medium");
    setGoalStatus(item ? statusOf(item) : "active");
    setCadence(item?.reminder?.cadence ?? "off");
    setNewCategory(item?.category ?? "Photography");
    setNewLink(item?.link ?? "");
    setShowAdd(true);
  }

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
    }).format(amount);

  const activeItems = items.filter((item) => statusOf(item) === "active");
  const totalSaved = activeItems.reduce((sum, item) => sum + Math.round(item.saved * 100), 0) / 100;
  const totalTarget = activeItems.reduce((sum, item) => sum + Math.round(item.price * 100), 0) / 100;
  const readyItems = activeItems.filter((item) => item.saved >= item.price);
  const remaining = activeItems.reduce((sum, item) => sum + Math.max(0, Math.round((item.price - item.saved) * 100)), 0) / 100;
  const overallProgress = totalTarget > 0 ? ((totalTarget - remaining) / totalTarget) * 100 : 0;

  const filteredItems = useMemo(
    () =>
      items.filter((item) =>
        statusOf(item) === filter && `${item.name} ${item.category} ${categoryNames[item.category] ?? ""}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [items, search, filter],
  );

  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const price = Number(newPrice);

    if (!newName.trim() || !Number.isFinite(price) || price <= 0) return;

    const emojiByCategory: Record<string, string> = {
      Photography: "📷",
      Music: "🎸",
      Gaming: "🎮",
      Technology: "💻",
      Other: "✨",
    };

    const link = safeLink(newLink.trim());
    if (newLink.trim() && !link) {
      const input = event.currentTarget.querySelector<HTMLInputElement>('input[type="url"]');
      input?.setCustomValidity(bn ? "একটি বৈধ পণ্যের লিংক লিখুন।" : "Enter a valid product URL.");
      input?.reportValidity();
      return;
    }

    const item: HobbyItem = {
      ...editing,
      id: editing?.id ?? Math.max(0, ...items.map(({ id }) => id)) + 1,
      name: newName.trim(),
      category: newCategory,
      emoji: emojiByCategory[newCategory] ?? "✨",
      price,
      saved: editing?.saved ?? 0,
      priority,
      status: goalStatus,
      targetDate,
      allocation: Number(allocation),
      reminder: cadence === "off" ? undefined : editing?.reminder?.cadence === cadence
        ? editing.reminder
        : { cadence, due: nextReminder(calendarDate(), cadence) },
      link,
      tint: editing?.tint ?? "from-violet-500/20 to-indigo-500/5",
    };
    setItems((current) => editing
      ? current.map((entry) => entry.id === editing.id ? item : entry)
      : [...current, item]);
    setFilter(goalStatus);
    dialog.current?.close();
  }

  function changeGoal(id: number, update: (goal: HobbyItem) => HobbyItem) {
    setItems((current) => current.map((goal) => goal.id === id ? update(goal) : goal));
  }

  function restoreWorkspace(restored: Workspace) {
    setItems(restored.items);
    setLanguage(restored.language);
    setBudget(restored.budget);
  }

  const historyGoal = history && items.find((goal) => goal.id === history.id);

  const navItems = [
    { label: t.overview, icon: LayoutDashboard, target: "overview" },
    { label: t.wishlist, icon: Gift, target: "wishlist" },
    { label: t.savings, icon: Wallet, target: "savings" },
    { label: bn ? "পরিকল্পনা" : "Planner", icon: Target, target: "planner" },
  ];

  return (
    <div className="min-h-screen text-[#f4f4f8]">
      {mobileMenu && (
        <button
          aria-label={bn ? "মেনু বন্ধ করুন" : "Close navigation"}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col border-r border-white/[0.07] bg-[#0d0f18] px-5 py-6 transition-transform lg:visible lg:translate-x-0 ${
          mobileMenu ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <a href="#" className="mb-10 flex items-center gap-3">
          <img src="/favicon.svg" width="40" height="40" alt="" />
          <div>
            <div className="text-lg font-bold tracking-tight">
              Hobby<span className="text-violet-400">Fund</span>
            </div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-[#777b91]">
              {bn ? "স্বপ্ন দেখুন। সঞ্চয় করুন।" : "Dream it. Save it."}
            </div>
          </div>
        </a>

        <div className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#777b91]">
          {bn ? "কর্মক্ষেত্র" : "WORKSPACE"}
        </div>
        <nav className="space-y-1">
          {navItems.map(({ label, icon: Icon, target }) => (
            <a key={target} href={`#${target}`} onClick={() => setMobileMenu(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#c5c5d2] hover:bg-white/[0.06]">
              <Icon size={18} /> {label}
            </a>
          ))}
        </nav>

        <div className="mt-auto rounded-2xl border border-violet-400/15 bg-gradient-to-br from-violet-500/[0.12] to-indigo-500/[0.04] p-4">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
            <Sparkles size={19} />
          </div>
          <div className="text-sm font-semibold">{bn ? "প্রতিটি স্বপ্ন গুরুত্বপূর্ণ।" : "Every dream counts."}</div>
          <p className="mt-1 text-xs leading-5 text-[#9a9caf]">
            {bn ? "আপনার পছন্দের জিনিসের জন্য সঞ্চয় করুন।" : "Save toward your next favourite thing."}
          </p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-violet-400 transition-all"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-[#9a9caf]">
            <span>Collection progress</span>
            <span>{Math.round(overallProgress)}%</span>
          </div>
        </div>

      </aside>

      <main id="overview" className="min-h-screen lg:ml-[252px]">
        <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-white/[0.07] bg-[#090b12]/85 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label={bn ? "মেনু খুলুন" : "Open navigation"}
              className="rounded-lg p-2 text-[#a3a5b7] hover:bg-white/[0.06] lg:hidden"
              onClick={() => setMobileMenu(true)}
            >
              <Menu size={20} />
            </button>
            <div className="hidden items-center gap-2 text-sm text-[#777b91] sm:flex">
              {bn ? "কর্মক্ষেত্র" : "Workspace"} <span>/</span>
              <span className="text-white">{t.overview}</span>
            </div>
            <span className="flex items-center gap-2 text-sm font-medium sm:hidden"><img src="/favicon.svg" width="28" height="28" alt="" />HobbyFund</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              lang={bn ? "en" : "bn"}
              onClick={() =>
                setLanguage((current) => (current === "en" ? "bn" : "en"))
              }
              className="rounded-xl border border-white/[0.09] px-3 py-2 text-xs font-semibold text-[#d7d5e8] hover:bg-white/[0.05]"
            >
              {language === "en" ? "বাংলা" : "English"}
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-[1450px] space-y-7 px-5 py-8 sm:px-8 sm:py-10">
          <section className="planner-hero fade-in flex flex-col justify-between gap-5 rounded-3xl p-6 sm:flex-row sm:items-end sm:p-8">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[0.07] px-3 py-1.5 text-xs text-violet-300">
                <Sparkles size={13} /> {bn ? "আপনার স্বপ্নের পরিকল্পনা" : "YOUR PERSONAL DREAM SPACE"}
              </div>
              <h1 className="max-w-3xl text-2xl font-semibold leading-tight tracking-tight sm:text-3xl lg:text-[38px]">
                {t.welcome}
              </h1>
              <p className="mt-3 text-sm leading-6 text-[#9699ab] sm:text-base">
                {t.subtitle}
              </p>
            </div>
            <button
              onClick={() => openForm()}
              className="accent-gradient inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5 hover:brightness-110"
            >
              <Plus size={17} /> {t.addItem}
            </button>
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title={t.totalSaved}
              value={formatMoney(totalSaved)}
              subtitle={bn ? "সব লক্ষ্য মিলিয়ে" : "Across your wishlist goals"}
              icon={<Wallet size={19} />}
              color="violet"
              trend={<ArrowUpRight size={15} />}
            />
            <StatCard
              title={t.goals}
              value={String(activeItems.length)}
              subtitle={bn ? "আপনার উইশলিস্টের আইটেম" : "Items in your wishlist"}
              icon={<Target size={19} />}
              color="blue"
              trend={<Heart size={15} />}
            />
            <StatCard
              title={t.ready}
              value={String(readyItems.length)}
              subtitle={bn ? "পূর্ণ অর্থায়িত লক্ষ্য" : "Goals fully funded"}
              icon={<Check size={19} />}
              color="green"
              trend={<ArrowUpRight size={15} />}
            />
            <StatCard
              title={t.remaining}
              value={formatMoney(remaining)}
              subtitle={bn ? "তালিকাভুক্ত লক্ষ্যগুলির জন্য" : "Across the listed targets"}
              icon={<Clock3 size={19} />}
              color="orange"
              trend={<ArrowDownRight size={15} />}
            />
          </section>

          <section id="savings" className="scroll-mt-24 grid grid-cols-1 gap-5 xl:grid-cols-[1.6fr_1fr]">
            <div className="panel rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">{t.monthGoal}</div>
                  <p className="mt-1 text-xs text-[#9699ab]">{t.monthCaption}</p>
                </div>
                <div className="rounded-lg border border-white/[0.08] px-3 py-2 text-xs text-[#b5b6c6]">
                  {t.currency}: {currency}
                </div>
              </div>

              <div className="mt-7 flex items-end justify-between gap-4">
                <div>
                  <div className="text-3xl font-semibold tracking-tight sm:text-4xl">
                    {formatMoney(totalSaved)}
                  </div>
                  <div className="mt-2 text-xs text-[#9699ab]">
                    {formatMoney(totalSaved)} / {formatMoney(totalTarget)}
                  </div>
                </div>
                <div className="pb-1 text-right">
                  <div className="text-lg font-semibold text-emerald-300">
                    {Math.round(overallProgress)}%
                  </div>
                  <div className="text-xs text-[#9699ab]">{t.progress}</div>
                </div>
              </div>

              <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-400 transition-all duration-500"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                  <div className="text-xs text-[#9699ab]">{t.totalSaved}</div>
                  <div className="mt-2 text-lg font-semibold">
                    {formatMoney(totalSaved)}
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                  <div className="text-xs text-[#9699ab]">{t.remaining}</div>
                  <div className="mt-2 text-lg font-semibold">
                    {formatMoney(remaining)}
                  </div>
                </div>
              </div>
              <p className="mt-4 text-[11px] leading-5 text-[#777b91]">
                {bn ? "আপনার পরিবর্তন এই ব্রাউজারে সংরক্ষিত থাকে।" : "Your changes are saved in this browser."}
              </p>
            </div>

            <div className="panel rounded-2xl p-5 sm:p-6">
              <h2 className="mb-4 text-sm font-semibold">{bn ? "আইটেম অনুযায়ী সঞ্চয়" : "Savings by item"}</h2>
              {activeItems.length ? (
                <ul className="space-y-2">
                  {activeItems.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3 text-sm">
                      <button className="min-w-0 truncate text-left text-violet-300" onClick={() => openForm(item)}>{item.name}</button>
                      <span className="shrink-0">{formatMoney(item.saved)}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-[#9699ab]">{t.noResults}</p>}
            </div>
          </section>

          <section id="wishlist" className="scroll-mt-24 space-y-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-lg font-semibold">{t.collection}</h2>
                <p className="mt-1 text-xs text-[#9699ab]">{t.allItems}</p>
              </div>
              <label className="flex max-w-full items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5 sm:w-[260px]">
                <Search size={16} className="shrink-0 text-[#777b91]" />
                <input
                  aria-label={t.search}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t.search}
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#777b91]"
                />
                {search && (
                  <button
                    aria-label={bn ? "অনুসন্ধান মুছুন" : "Clear search"}
                    onClick={() => setSearch("")}
                    className="text-[#777b91]"
                  >
                    <X size={14} />
                  </button>
                )}
              </label>
            </div>

            <div className="flex flex-wrap gap-2" aria-label={bn ? "লক্ষ্যের অবস্থা" : "Goal status filter"}>
              {statuses.map((status) => <button key={status} className="planner-button" aria-pressed={filter === status}
                onClick={() => setFilter(status)}>{statusNames[status][bn ? 1 : 0]}</button>)}
            </div>
            {filteredItems.length === 0 ? (
              <div className="panel rounded-2xl p-10 text-center text-sm text-[#9699ab]">
                {t.noResults}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {filteredItems.map((item) => (
                  <WishlistCard
                    key={item.id}
                    item={item}
                    currency={currency}
                    language={language}
                    onEdit={() => openForm(item)}
                    onHistory={(mode) => setHistory({ id: item.id, mode })}
                  />
                ))}
              </div>
            )}
          </section>

          <PlannerPanel workspace={{ items, language, budget }} money={formatMoney} onBudget={setBudget}
            onChangeGoal={changeGoal} onRestore={restoreWorkspace} />

          <CloudSync workspace={{ items, language, budget }} onRestore={restoreWorkspace} />

          <footer className="flex flex-col justify-between gap-3 border-t border-white/[0.07] py-5 text-xs text-[#777b91] sm:flex-row sm:items-center">
            <span>© 2026 HobbyFund · {bn ? "স্বপ্ন দেখুন। সঞ্চয় করুন।" : "Dream it. Save it."}</span>
            {storageError && <p role="alert">{bn ? "পরিবর্তন সংরক্ষণ করা যায়নি।" : "Changes could not be saved in this browser."}</p>}
          </footer>
        </div>
      </main>

      {history && historyGoal && <GoalHistory key={history.id} item={historyGoal} bengali={bn} money={formatMoney}
        initialMode={history.mode} onClose={() => setHistory(null)} onUpdate={(update) => changeGoal(history.id, update)} />}
      {showAdd && (
        <dialog ref={dialog} aria-labelledby="item-form-title" onClose={() => setShowAdd(false)}
          className="panel m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-2xl p-6 text-white backdrop:bg-black/70">
          <form
            onSubmit={addItem}
            className="w-full"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 id="item-form-title" className="text-lg font-semibold">{editing ? (bn ? "আইটেম সম্পাদনা" : "Edit wishlist item") : t.addTitle}</h2>
              </div>
              <button
                type="button"
                aria-label={bn ? "ফর্ম বন্ধ করুন" : "Close form"}
                onClick={() => dialog.current?.close()}
                className="rounded-lg p-2 text-[#9699ab] hover:bg-white/[0.06]"
              >
                <X size={18} />
              </button>
            </div>

            <label className="mb-4 block text-sm">
              <span className="mb-2 block text-[#c5c5d2]">{t.itemName}</span>
              <input
                autoFocus
                required
                maxLength={120}
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder={bn ? "যেমন, মেকানিক্যাল কীবোর্ড" : "e.g. Mechanical keyboard"}
                className="w-full rounded-xl border border-white/[0.1] bg-black/20 px-3 py-3 outline-none focus:border-violet-400"
              />
            </label>

            <label className="mb-4 block text-sm">
              <span className="mb-2 block text-[#c5c5d2]">{t.itemPrice}</span>
              <input
                required
                min="0.01"
                max="1000000000000"
                step="0.01"
                type="number"
                value={newPrice}
                onChange={(event) => setNewPrice(event.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-white/[0.1] bg-black/20 px-3 py-3 outline-none focus:border-violet-400"
              />
            </label>

            <label className="mb-6 block text-sm">
              <span className="mb-2 block text-[#c5c5d2]">{t.category}</span>
              <select
                value={newCategory}
                onChange={(event) => setNewCategory(event.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#12141f] px-3 py-3 outline-none focus:border-violet-400"
              >
                {["Photography", "Music", "Gaming", "Technology", "Other"].map(
                  (category) => (
                    <option key={category} value={category}>{bn ? categoryNames[category] : category}</option>
                  ),
                )}
              </select>
            </label>

            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <label>{bn ? "লক্ষ্যের তারিখ" : "Target date"}
                <input className="planner-input" type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
              </label>
              <label>{bn ? "মাসিক বরাদ্দ" : "Monthly allocation"}
                <input className="planner-input" type="number" min="0" max="1000000000000" step="0.01" value={allocation} onChange={(event) => setAllocation(event.target.value)} />
              </label>
              <label>{bn ? "অগ্রাধিকার" : "Priority"}
                <select className="planner-input" value={priority} onChange={(event) => setPriority(event.target.value as HobbyItem["priority"])}>
                  {priorities.map((option, index) => <option key={option} value={option}>{bn ? ["উচ্চ", "মাঝারি", "কম"][index] : option}</option>)}
                </select>
              </label>
              <label>{bn ? "অবস্থা" : "Status"}
                <select className="planner-input" value={goalStatus} onChange={(event) => setGoalStatus(event.target.value as GoalStatus)}>
                  {statuses.map((option) => <option key={option} value={option}>{statusNames[option][bn ? 1 : 0]}</option>)}
                </select>
              </label>
              <label>{bn ? "অনুস্মারক" : "Reminder"}
                <select className="planner-input" value={cadence} onChange={(event) => setCadence(event.target.value as Cadence)}>
                  {cadences.map((option, index) => <option key={option} value={option}>{(bn ? ["বন্ধ", "সাপ্তাহিক", "মাসিক"] : ["Off", "Weekly", "Monthly"])[index]}</option>)}
                </select>
              </label>
            </div>
            <label className="mb-6 block text-sm">
              {bn ? "পণ্যের লিংক (ঐচ্ছিক)" : "Product link (optional)"}
              <input type="url" pattern="https?://.+" value={newLink} onChange={(event) => { event.target.setCustomValidity(""); setNewLink(event.target.value); }}
                className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3" />
            </label>
            {editing && <button type="button" className="mb-4 text-sm text-rose-300" onClick={() => {
              if (window.confirm(bn ? "আইটেমটি মুছে ফেলবেন?" : "Delete this wishlist item?")) {
                setItems((current) => current.filter(({ id }) => id !== editing.id));
                dialog.current?.close();
              }
            }}>{bn ? "মুছুন" : "Delete item"}</button>}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => dialog.current?.close()}
                className="flex-1 rounded-xl border border-white/[0.1] px-4 py-3 text-sm text-[#c5c5d2] hover:bg-white/[0.04]"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="accent-gradient flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
              >
                <Plus size={16} /> {editing ? (bn ? "সংরক্ষণ" : "Save changes") : t.add}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
  trend,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: ReactNode;
  color: "violet" | "blue" | "green" | "orange";
  trend: ReactNode;
}) {
  const colors = {
    violet: "bg-violet-400/10 text-violet-300",
    blue: "bg-blue-400/10 text-blue-300",
    green: "bg-emerald-400/10 text-emerald-300",
    orange: "bg-amber-400/10 text-amber-300",
  };

  return (
    <div className="panel rounded-2xl p-5 transition hover:border-white/[0.13]">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs text-[#9699ab]">{title}</div>
        <div className={`rounded-xl p-2.5 ${colors[color]}`}>{icon}</div>
      </div>
      <div className="mt-5 text-2xl font-semibold tracking-tight sm:text-[27px]">
        {value}
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#9699ab]">
        <span className={colors[color]}>{trend}</span>
        {subtitle}
      </div>
    </div>
  );
}

function WishlistCard({
  item,
  currency,
  language,
  onEdit,
  onHistory,
}: {
  item: HobbyItem;
  currency: string;
  language: Language;
  onEdit: () => void;
  onHistory: (mode: "savings" | "prices") => void;
}) {
  const money = (amount: number) =>
    new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
    }).format(amount);

  const funded = Math.min(100, (item.saved / item.price) * 100);
  const ready = item.saved >= item.price;
  const weekly = weeklyNeed(item, calendarDate());
  const labels = {
    en: { saved: "Saved", remaining: "remaining", ready: "Ready to buy", buy: "View item", high: "High", medium: "Medium", low: "Low" },
    bn: { saved: "জমা", remaining: "বাকি", ready: "কেনার জন্য প্রস্তুত", buy: "আইটেম দেখো", high: "উচ্চ", medium: "মাঝারি", low: "কম" },
  }[language];

  return (
    <article className="panel group overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1 hover:border-violet-400/20">
      <div
        className={`relative flex h-[155px] items-center justify-center overflow-hidden bg-gradient-to-br ${item.tint}`}
      >
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(#aaa_0.7px,transparent_0.7px)] [background-size:16px_16px]" />
        <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-white/10 bg-black/20 text-5xl shadow-xl backdrop-blur-sm transition duration-300 group-hover:scale-105">
          {item.emoji}
        </div>
        <span className="absolute left-4 top-4 rounded-lg border border-white/[0.08] bg-[#10111b]/75 px-2.5 py-1.5 text-[10px] text-[#d0cee1] backdrop-blur">
          {language === "bn" ? categoryNames[item.category] : item.category}
        </span>
        <span
          className={`absolute right-4 top-4 rounded-lg px-2.5 py-1.5 text-[10px] ${
            ready
              ? "border border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
              : "border border-white/[0.08] bg-black/20 text-[#c4c4d3]"
          }`}
        >
          {ready ? labels.ready : `${Math.round(funded)}%`}
        </span>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold">{item.name}</h3>
            <p className="mt-1.5 text-xs text-[#9699ab]">
              {labels.saved}: {money(item.saved)}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-base font-semibold">{money(item.price)}</div>
            <div className="mt-1 text-[10px] text-[#777b91]">{labels.remaining}</div>
          </div>
        </div>

        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              ready ? "bg-emerald-400" : "bg-gradient-to-r from-violet-500 to-indigo-400"
            }`}
            style={{ width: `${funded}%` }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-[10px] text-[#9699ab]">
          <span>{Math.round(funded)}% {language === "bn" ? "সঞ্চিত" : "funded"}</span>
          <span>
            {ready ? labels.ready : money(Math.max(0, item.price - item.saved))}
          </span>
        </div>

        {item.targetDate && <p className="mt-3 text-xs text-violet-200">
          {item.targetDate}{weekly !== null && ` · ${money(weekly)} ${language === "bn" ? "প্রতি সপ্তাহে" : "per week"}`}
        </p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="planner-button planner-primary" onClick={() => onHistory("savings")}>{language === "bn" ? "সঞ্চয় যোগ করুন" : "Add savings"}</button>
          <button className="planner-button" onClick={() => onHistory("prices")}>{language === "bn" ? "মূল্যের ইতিহাস" : "Price history"}</button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-4">
          <div className="text-[10px] text-[#9699ab]">
            {language === "bn" ? "অগ্রাধিকার" : "Priority"}:{" "}
            <span className="text-[#d3d1df]">
              {language === "bn"
                ? item.priority === "High"
                  ? labels.high
                  : item.priority === "Medium"
                    ? labels.medium
                    : labels.low
                : item.priority}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={onEdit} className="rounded-lg border border-white/10 px-3 py-2 text-xs">
              {language === "bn" ? "সম্পাদনা" : "Edit"}
            </button>
            {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs">
              {labels.buy} <ExternalLink size={12} />
            </a>}
          </div>
        </div>
      </div>
    </article>
  );
}

export default App;
