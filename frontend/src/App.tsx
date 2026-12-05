import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Compass,
  ExternalLink,
  Gift,
  Heart,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Wallet,
  X,
} from "lucide-react";

type Language = "en" | "bn";

type HobbyItem = {
  id: number;
  name: string;
  category: string;
  emoji: string;
  price: number;
  saved: number;
  priority: "High" | "Medium" | "Low";
  link: string;
  tint: string;
};

const initialItems: HobbyItem[] = [
  {
    id: 1,
    name: "Sony Alpha Camera",
    category: "Photography",
    emoji: "📷",
    price: 32000,
    saved: 18500,
    priority: "High",
    link: "https://www.sony.co.in/",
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
    link: "https://www.amazon.in/",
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
    link: "https://www.amazon.in/",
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
    monthGoal: "Monthly savings goal",
    monthCaption: "Your personal savings target",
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
    monthGoal: "মাসিক সঞ্চয়ের লক্ষ্য",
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

const currencies = [
  { code: "INR", symbol: "₹", label: "Indian Rupee" },
  { code: "BDT", symbol: "৳", label: "Bangladeshi Taka" },
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
];

function App() {
  const [language, setLanguage] = useState<Language>("en");
  const [currency, setCurrency] = useState("INR");
  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newCategory, setNewCategory] = useState("Photography");
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">(
    "checking",
  );

  const t = copy[language];

  useEffect(() => {
    const controller = new AbortController();

    fetch("http://127.0.0.1:8001/api/health/", {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("API unavailable");
        const result = await response.json();
        if (result.database !== "ok") throw new Error("Database unavailable");
        setApiStatus("online");
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setApiStatus("offline");
      });

    return () => controller.abort();
  }, []);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);

  const totalSaved = items.reduce((sum, item) => sum + item.saved, 0);
  const totalTarget = items.reduce((sum, item) => sum + item.price, 0);
  const readyItems = items.filter((item) => item.saved >= item.price);
  const remaining = Math.max(0, totalTarget - totalSaved);
  const overallProgress =
    totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0;

  const filteredItems = useMemo(
    () =>
      items.filter((item) =>
        `${item.name} ${item.category}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [items, search],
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

    setItems((current) => [
      ...current,
      {
        id: Date.now(),
        name: newName.trim(),
        category: newCategory,
        emoji: emojiByCategory[newCategory] ?? "✨",
        price,
        saved: 0,
        priority: "Medium",
        link: "https://www.google.com/search",
        tint: "from-violet-500/20 to-indigo-500/5",
      },
    ]);

    setNewName("");
    setNewPrice("");
    setShowAdd(false);
  }

  const navItems = [
    { label: t.overview, icon: LayoutDashboard },
    { label: t.hobbies, icon: Heart },
    { label: t.wishlist, icon: Gift },
    { label: t.savings, icon: Wallet },
    { label: t.analytics, icon: Compass },
  ];

  return (
    <div className="min-h-screen text-[#f4f4f8]">
      {mobileMenu && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col border-r border-white/[0.07] bg-[#0d0f18] px-5 py-6 transition-transform lg:translate-x-0 ${
          mobileMenu ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <a href="#" className="mb-10 flex items-center gap-3">
          <div className="accent-gradient flex h-10 w-10 items-center justify-center rounded-xl shadow-lg shadow-violet-900/30">
            <Heart size={21} fill="white" strokeWidth={1.8} />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight">
              Hobby<span className="text-violet-400">Fund</span>
            </div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-[#777b91]">
              Dream it. Save it.
            </div>
          </div>
        </a>

        <div className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#777b91]">
          WORKSPACE
        </div>
        <nav className="space-y-1">
          {navItems.map(({ label, icon: Icon }, index) => (
            <button
              key={label}
              onClick={() => {
                setMobileMenu(false);
                if (index === 2) {
                  document
                    .getElementById("wishlist")
                    ?.scrollIntoView({ behavior: "smooth" });
                } else if (index === 0) {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                index === 0
                  ? "bg-violet-500/15 font-medium text-violet-300 ring-1 ring-violet-400/15"
                  : "text-[#9a9caf] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <Icon size={18} />
              {label}
              {index === 2 && (
                <span className="ml-auto rounded-md bg-white/[0.07] px-2 py-0.5 text-xs">
                  {items.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mb-3 mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#777b91]">
          PREFERENCES
        </div>
        <button className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-[#9a9caf] hover:bg-white/[0.04]">
          <Settings2 size={18} /> {t.settings}
        </button>

        <div className="mt-auto rounded-2xl border border-violet-400/15 bg-gradient-to-br from-violet-500/[0.12] to-indigo-500/[0.04] p-4">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
            <Sparkles size={19} />
          </div>
          <div className="text-sm font-semibold">Every dream counts.</div>
          <p className="mt-1 text-xs leading-5 text-[#9a9caf]">
            Your next favourite thing is one goal away.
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

        <div className="mt-5 flex items-center gap-3 border-t border-white/[0.07] pt-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-indigo-600 text-sm font-semibold">
            H
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium">Hobby Explorer</div>
            <div className="text-xs text-[#777b91]">Local preview</div>
          </div>
          <ChevronDown size={16} className="text-[#777b91]" />
        </div>
      </aside>

      <main className="min-h-screen lg:ml-[252px]">
        <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-white/[0.07] bg-[#090b12]/85 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              className="rounded-lg p-2 text-[#a3a5b7] hover:bg-white/[0.06] lg:hidden"
              onClick={() => setMobileMenu(true)}
            >
              <Menu size={20} />
            </button>
            <div className="hidden items-center gap-2 text-sm text-[#777b91] sm:flex">
              Workspace <span>/</span>
              <span className="text-white">{t.overview}</span>
            </div>
            <span className="text-sm font-medium sm:hidden">HobbyFund</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <label className="flex items-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.025] px-2 py-2 sm:px-3">
              <CircleDollarSign size={15} className="text-violet-300" />
              <span className="sr-only">{t.currency}</span>
              <select
                aria-label={t.currency}
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                className="max-w-[86px] bg-transparent text-xs text-white outline-none sm:max-w-none"
              >
                {currencies.map((c) => (
                  <option className="bg-[#151522]" key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </label>
            <button
              aria-label="Toggle language"
              onClick={() =>
                setLanguage((current) => (current === "en" ? "bn" : "en"))
              }
              className="rounded-xl border border-white/[0.09] px-3 py-2 text-xs font-semibold text-[#d7d5e8] hover:bg-white/[0.05]"
            >
              {language === "en" ? "বাংলা" : "English"}
            </button>
            <button
              aria-label="Notifications"
              className="relative rounded-xl border border-white/[0.09] p-2.5 text-[#a3a5b7] hover:bg-white/[0.05]"
            >
              <Bell size={17} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-400" />
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-[1450px] space-y-7 px-5 py-8 sm:px-8 sm:py-10">
          <section className="fade-in flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[0.07] px-3 py-1.5 text-xs text-violet-300">
                <Sparkles size={13} /> YOUR PERSONAL DREAM SPACE
              </div>
              <h1 className="max-w-3xl text-2xl font-semibold leading-tight tracking-tight sm:text-3xl lg:text-[38px]">
                {t.welcome}
              </h1>
              <p className="mt-3 text-sm leading-6 text-[#9699ab] sm:text-base">
                {t.subtitle}
              </p>
            </div>
            <button
              onClick={() => setShowAdd(true)}
              className="accent-gradient inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5 hover:brightness-110"
            >
              <Plus size={17} /> {t.addItem}
            </button>
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title={t.totalSaved}
              value={formatMoney(totalSaved)}
              subtitle="Across your demo goals"
              icon={<Wallet size={19} />}
              color="violet"
              trend={<ArrowUpRight size={15} />}
            />
            <StatCard
              title={t.goals}
              value={String(items.length)}
              subtitle="Items in your wishlist"
              icon={<Target size={19} />}
              color="blue"
              trend={<Heart size={15} />}
            />
            <StatCard
              title={t.ready}
              value={String(readyItems.length)}
              subtitle="Goals fully funded"
              icon={<Check size={19} />}
              color="green"
              trend={<ArrowUpRight size={15} />}
            />
            <StatCard
              title={t.remaining}
              value={formatMoney(remaining)}
              subtitle="Across the listed targets"
              icon={<Clock3 size={19} />}
              color="orange"
              trend={<ArrowDownRight size={15} />}
            />
          </section>

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.6fr_1fr]">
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
                  <div className="text-xs text-[#9699ab]">{t.available}</div>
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
                {t.preview}. Currency selection changes formatting only; live
                foreign-exchange conversion will be implemented separately.
              </p>
            </div>

            <div className="panel flex flex-col rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">{t.activity}</div>
                  <div className="mt-1 text-xs text-[#9699ab]">
                    Your savings timeline
                  </div>
                </div>
                <div className="rounded-xl bg-violet-400/10 p-2.5 text-violet-300">
                  <Clock3 size={18} />
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center py-7 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.025] text-violet-300">
                  <Sparkles size={24} />
                </div>
                <div className="mt-4 text-sm font-medium">{t.activityText}</div>
                <p className="mt-2 max-w-[240px] text-xs leading-5 text-[#9699ab]">
                  {t.activityHint}
                </p>
              </div>
            </div>
          </section>

          <section id="wishlist" className="scroll-mt-24 space-y-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="text-lg font-semibold">{t.collection}</div>
                <p className="mt-1 text-xs text-[#9699ab]">{t.allItems}</p>
              </div>
              <label className="flex max-w-full items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5 sm:w-[260px]">
                <Search size={16} className="shrink-0 text-[#777b91]" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t.search}
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#777b91]"
                />
                {search && (
                  <button
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                    className="text-[#777b91]"
                  >
                    <X size={14} />
                  </button>
                )}
              </label>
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
                    onBuy={() => window.open(item.link, "_blank", "noopener,noreferrer")}
                  />
                ))}
              </div>
            )}
          </section>

          <footer className="flex flex-col justify-between gap-3 border-t border-white/[0.07] py-5 text-xs text-[#777b91] sm:flex-row sm:items-center">
            <span>© 2026 HobbyFund · Dream it. Save it.</span>
            <span className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  apiStatus === "online"
                    ? "bg-emerald-400"
                    : apiStatus === "offline"
                      ? "bg-rose-400"
                      : "animate-pulse bg-amber-300"
                }`}
              />
              {t.connected}:{" "}
              {apiStatus === "online"
                ? t.online
                : apiStatus === "offline"
                  ? t.offline
                  : t.checking}
              {apiStatus === "online" && <ShieldCheck size={14} />}
            </span>
          </footer>
        </div>
      </main>

      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowAdd(false);
          }}
        >
          <form
            onSubmit={addItem}
            className="panel w-full max-w-md rounded-2xl p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">{t.addTitle}</h2>
                <p className="mt-1 text-xs text-[#9699ab]">
                  Preview only — persistence comes in a later phase.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close form"
                onClick={() => setShowAdd(false)}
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
                placeholder="e.g. Mechanical keyboard"
                className="w-full rounded-xl border border-white/[0.1] bg-black/20 px-3 py-3 outline-none focus:border-violet-400"
              />
            </label>

            <label className="mb-4 block text-sm">
              <span className="mb-2 block text-[#c5c5d2]">{t.itemPrice}</span>
              <input
                required
                min="0.01"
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
                    <option key={category}>{category}</option>
                  ),
                )}
              </select>
            </label>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="flex-1 rounded-xl border border-white/[0.1] px-4 py-3 text-sm text-[#c5c5d2] hover:bg-white/[0.04]"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="accent-gradient flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
              >
                <Plus size={16} /> {t.add}
              </button>
            </div>
          </form>
        </div>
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
  onBuy,
}: {
  item: HobbyItem;
  currency: string;
  language: Language;
  onBuy: () => void;
}) {
  const money = (amount: number) =>
    new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);

  const funded = Math.min(100, (item.saved / item.price) * 100);
  const ready = item.saved >= item.price;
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
          {item.category}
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
          <span>{Math.round(funded)}% funded</span>
          <span>
            {ready ? labels.ready : money(Math.max(0, item.price - item.saved))}
          </span>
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
          <button
            onClick={onBuy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] px-3 py-2 text-xs font-medium text-[#dedceb] transition hover:border-violet-400/30 hover:bg-violet-400/[0.08]"
          >
            {labels.buy} <ExternalLink size={12} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default App;
