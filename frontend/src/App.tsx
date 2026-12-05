import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Bell,
  ExternalLink,
  Gift,
  Landmark,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  Settings,
  Target,
  Wallet,
  X,
} from "lucide-react";

import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";

import Overview from "./Overview";
import CompletePurchase from "./CompletePurchase";
import ProductImageField from "./ProductImageField";
import AccountsPage from "./AccountsPage";
import { completeAccountPurchase, fundingByGoal, ledgerFor, purchaseCapacity, transactionLimit, type Transaction } from "./accounts";
import GoalHistory from "./GoalHistory";
import CloudSync from "./CloudSync";
import PlannerPanel, { BackupPanel, ReminderPanel } from "./PlannerPanel";
import { calendarDate, cadences, cents, nextReminder, parseWorkspace, priorities, safeLink, statusOf, statuses, weeklyNeed, type Cadence, type GoalStatus, type HobbyItem, type Language, type Workspace } from "./planner";

const legacyExamples: HobbyItem[] = [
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
    if (saved) {
      const data = JSON.parse(saved);
      const workspace = parseWorkspace(data);
      if (data.seedless === true) return workspace;

      const usedGoalIds = new Set(workspace.accounts?.flatMap((account) =>
        account.transactions.map((entry) => entry.goalId)));
      const items = workspace.items.filter((item) => {
        if (usedGoalIds.has(item.id) || item.contributions !== undefined || item.prices?.length ||
          item.targetDate || item.allocation || item.reminder || statusOf(item) !== "active") return true;
        return !legacyExamples.some((example) =>
          Object.entries(example).every(([key, value]) => item[key as keyof HobbyItem] === value));
      });
      return { ...workspace, items };
    }
  } catch {
    // Keep the dashboard usable when storage is unavailable or unreadable.
  }
  return { items: [], language: "en", budget: 0, accounts: [] };
}

const statusNames = {
  active: ["Active", "সক্রিয়"],
  paused: ["Paused", "স্থগিত"],
  purchased: ["Purchased", "কেনা হয়েছে"],
  archived: ["Archived", "সংরক্ষিত"],
} as const;

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const content = useRef<HTMLDivElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const previousPath = useRef(location.pathname);
  const storageVersion = useRef<string | null>(null);
  const damagedStorage = useRef(false);
  const [workspace] = useState(() => {
    try {
      storageVersion.current = localStorage.getItem(storageKey);
      if (storageVersion.current !== null) parseWorkspace(JSON.parse(storageVersion.current));
    } catch {
      damagedStorage.current = true;
    }
    return readWorkspace();
  });
  const [language, setLanguage] = useState(workspace.language);
  const [items, setItems] = useState(workspace.items);
  const [accounts, setAccounts] = useState(workspace.accounts ?? []);
  const funding = useMemo(() => fundingByGoal(accounts), [accounts]);
  const fundedItems = useMemo(() => items.map((item) => {
    const linked = funding.get(item.id);
    return linked ? { ...item, saved: (cents(item.saved) + linked.reserved + linked.spent) / 100 } : item;
  }), [items, funding]);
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
  const [newImage, setNewImage] = useState("");
  const [purchasing, setPurchasing] = useState<number | null>(null);
  const [purchaseNotice, setPurchaseNotice] = useState("");
  const purchaseLock = useRef(false);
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

  const saveWorkspace = useCallback((next: Workspace) => {
    try {
      const current = localStorage.getItem(storageKey);
      if (damagedStorage.current || current !== storageVersion.current) {
        setStorageError(true);
        return false;
      }
      const encoded = JSON.stringify({ ...next, seedless: true });
      if (encoded !== current) localStorage.setItem(storageKey, encoded);
      storageVersion.current = encoded;
      setStorageError(false);
      return true;
    } catch {
      setStorageError(true);
      return false;
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    saveWorkspace({ items, language, budget, accounts });
  }, [items, language, budget, accounts, saveWorkspace]);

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
    setNewImage(item?.image ?? "");
    setShowAdd(true);
  }

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
    }).format(amount);

  const requestedGoal = Number(new URLSearchParams(location.search).get("goal"));
  const linkedGoal = fundedItems.find((item) => item.id === requestedGoal);
  const savingsItems = linkedGoal ? [linkedGoal] : fundedItems;
  const filteredItems = useMemo(
    () =>
      linkedGoal ? [linkedGoal] : fundedItems.filter((item) =>
        statusOf(item) === filter && `${item.name} ${item.category} ${categoryNames[item.category] ?? ""}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [fundedItems, search, filter, linkedGoal],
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

    // Keep identifiers referenced by past account transactions out of circulation.
    const usedIds = new Set([...items.map(({ id }) => id), ...funding.keys()]);
    let nextId = 1;
    while (usedIds.has(nextId)) nextId += 1;
    const item: HobbyItem = {
      ...editing,
      id: editing?.id ?? nextId,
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
      image: newImage || undefined,
      tint: editing?.tint ?? "from-violet-500/20 to-indigo-500/5",
    };
    setItems((current) => editing
      ? current.map((entry) => entry.id === editing.id ? item : entry)
      : [...current, item]);
    setFilter(goalStatus);
    dialog.current?.close();
    if (!editing) navigate("/wishlist");
  }

  function changeGoal(id: number, update: (goal: HobbyItem) => HobbyItem) {
    setItems((current) => current.map((goal) => goal.id === id ? update(goal) : goal));
  }

  function restoreWorkspace(restored: Workspace) {
    try {
      storageVersion.current = localStorage.getItem(storageKey);
      damagedStorage.current = false;
    } catch {
      setStorageError(true);
    }
    setItems(restored.items);
    setLanguage(restored.language);
    setBudget(restored.budget);
    setAccounts(restored.accounts ?? []);
  }

  function recordTransaction(accountId: string, entry: Transaction) {
    const account = accounts.find(({ id }) => id === accountId);
    if (!account || account.archived || account.transactions.length >= transactionLimit) return false;
    const updated = { ...account, transactions: [...account.transactions, entry] };
    try {
      ledgerFor(updated);
      const next = accounts.map((current) => current.id === accountId ? updated : current);
      if (!saveWorkspace({ items, language, budget, accounts: next })) return false;
      setAccounts(next);
      return true;
    } catch {
      return false;
    }
  }

  function manageAccount(accountId: string, action: "delete" | "archive" | "restore") {
    setAccounts((current) => current.flatMap((account) => {
      if (account.id !== accountId) return [account];
      if (action === "delete") return account.transactions.length === 0 ? [] : [account];
      if (action === "archive" && ledgerFor(account).balance !== 0) return [account];
      return [{ ...account, archived: action === "archive" }];
    }));
  }

  const purchaseGoal = items.find((item) => item.id === purchasing);
  function purchaseDue(item: HobbyItem) {
    return Math.max(0, cents(item.price) - (funding.get(item.id)?.spent ?? 0));
  }
  function purchaseGap(item: HobbyItem) {
    return Math.max(0, purchaseDue(item) - Math.max(0, ...accounts.map((account) => purchaseCapacity(account, item.id))));
  }
  function openPurchase(id: number) {
    purchaseLock.current = false;
    setPurchaseNotice("");
    setPurchasing(id);
  }
  function finishPurchase(accountId: string) {
    if (!purchaseGoal || statusOf(purchaseGoal) === "purchased" || purchaseLock.current) return false;
    const paise = purchaseDue(purchaseGoal);
    try {
      purchaseLock.current = true;
      const purchase = {
        id: crypto.randomUUID(), kind: "purchase" as const, paise, date: calendarDate(),
        note: "", goalId: purchaseGoal.id, goalName: purchaseGoal.name,
      };
      const next = completeAccountPurchase(accounts, accountId, purchase);
      const nextItems = items.map((item) => item.id === purchaseGoal.id
        ? { ...item, status: "purchased" as const, reminder: undefined } : item);
      if (!saveWorkspace({ items: nextItems, accounts: next, budget, language })) {
        purchaseLock.current = false;
        return false;
      }
      setAccounts(next);
      setItems(nextItems);
      setFilter("purchased");
      setPurchaseNotice(bn ? `${purchaseGoal.name} কেনা হয়েছে।` : `${purchaseGoal.name} marked as purchased.`);
      return true;
    } catch {
      purchaseLock.current = false;
      return false;
    }
  }

  const historyGoal = history && items.find((goal) => goal.id === history.id);

  const navItems = [
    { label: t.overview, icon: LayoutDashboard, path: "/" },
    { label: t.wishlist, icon: Gift, path: "/wishlist" },
    { label: bn ? "সঞ্চয়" : "Savings", icon: Wallet, path: "/savings" },
    { label: bn ? "সঞ্চয় অ্যাকাউন্ট" : "Savings accounts", icon: Landmark, path: "/accounts" },
    { label: bn ? "পরিকল্পনা" : "Planner", icon: Target, path: "/planner" },
    { label: bn ? "অনুস্মারক" : "Reminders", icon: Bell, path: "/reminders" },
    { label: t.settings, icon: Settings, path: "/settings" },
  ];
  const page = navItems.find(({ path }) => path === (location.pathname.replace(/\/+$/, "") || "/"));
  const workspaceData = { items, language, budget, accounts };
  const notFound = bn ? "পৃষ্ঠা পাওয়া যায়নি" : "Page not found";

  useEffect(() => {
    document.title = `${page?.label ?? notFound} · HobbyFund`;
    if (previousPath.current !== location.pathname) {
      previousPath.current = location.pathname;
      setMobileMenu(false);
      window.scrollTo(0, 0);
      content.current?.focus({ preventScroll: true });
    }
  }, [location.pathname, notFound, page?.label]);

  useEffect(() => {
    if (location.pathname !== "/") return;
    const legacy: Record<string, string> = {
      "#overview": "/", "#wishlist": "/wishlist", "#savings": "/savings",
      "#planner": "/planner", "#sync": "/settings",
    };
    const path = legacy[location.hash];
    if (path) navigate(path + location.search, { replace: true });
  }, [location.hash, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!mobileMenu) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenu(false);
        menuTrigger.current?.focus();
      }
    };
    const drawer = document.getElementById("workspace-navigation");
    (drawer?.querySelector<HTMLAnchorElement>('[aria-current="page"]') ?? drawer?.querySelector("a"))?.focus();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileMenu]);

  function pageHeading(title: string, description: string) {
    return (
      <div className="mb-5">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#acafc3]">{description}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#f4f4f8]">
      {mobileMenu && (
        <button
          aria-label={bn ? "মেনু বন্ধ করুন" : "Close navigation"}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => { setMobileMenu(false); menuTrigger.current?.focus(); }}
        />
      )}

      <aside id="workspace-navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col border-r border-white/[0.07] bg-[#0d0f18] overflow-y-auto px-5 py-6 transition-transform lg:visible lg:translate-x-0 ${
          mobileMenu ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <Link to="/" onClick={() => setMobileMenu(false)} className="mb-10 flex items-center gap-3">
          <img src="/favicon.svg" width="40" height="40" alt="" />
          <div>
            <div className="text-lg font-bold tracking-tight">
              Hobby<span className="text-violet-400">Fund</span>
            </div>
          </div>
        </Link>

        <nav aria-label={bn ? "কর্মক্ষেত্র" : "Workspace"} className="space-y-1">
          {navItems.map(({ label, icon: Icon, path }) => (
            <NavLink key={path} to={path} end onClick={() => {
              setMobileMenu(false);
              if (location.pathname === path) content.current?.focus();
            }} className="app-nav-link">
              <Icon aria-hidden="true" size={18} /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-h-screen lg:ml-[252px]">
        <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-white/[0.07] bg-[#090b12]/85 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              ref={menuTrigger}
              aria-label={bn ? "মেনু খুলুন" : "Open navigation"}
              aria-controls="workspace-navigation"
              aria-expanded={mobileMenu}
              className="rounded-lg p-2 text-[#a3a5b7] hover:bg-white/[0.06] lg:hidden"
              onClick={() => setMobileMenu(true)}
            >
              <Menu size={20} />
            </button>
            <div className="hidden items-center gap-2 text-sm text-[#777b91] sm:flex">
              {bn ? "কর্মক্ষেত্র" : "Workspace"} <span>/</span>
              <span className="text-white">{page?.label ?? notFound}</span>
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

        <main ref={content} tabIndex={-1} className="mx-auto max-w-[1450px] space-y-7 px-4 py-6 outline-none sm:px-8 sm:py-9">
          {purchaseNotice && <p role="status" className="text-sm text-emerald-200">{purchaseNotice}</p>}
          <Routes>
            <Route path="/" element={<Overview items={fundedItems} accounts={accounts} onDeposit={recordTransaction} language={language} money={formatMoney}
              purchaseGap={purchaseGap} onPurchase={openPurchase} onAdd={() => openForm()} onSavings={(id) => setHistory({ id, mode: "savings" })} />} />
            <Route path="/wishlist" element={
              <section className="space-y-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              {pageHeading(t.wishlist, bn ? "পছন্দের জিনিস, লক্ষ্যমূল্য এবং অগ্রগতি দেখুন।" : "Manage the items you want and track progress toward each target.")}
              {!linkedGoal && <label className="flex max-w-full items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5 sm:w-[260px]">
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
              </label>}
              <button className="dashboard-action shrink-0" onClick={() => openForm()}><Plus size={17} />{t.addItem}</button>
            </div>

            {linkedGoal ? <Link className="dashboard-link" to="/wishlist">{bn ? "সব পণ্য দেখুন" : "Show all wishlist items"}</Link> : <div role="group" className="flex flex-wrap gap-2" aria-label={bn ? "লক্ষ্যের অবস্থা" : "Goal status filter"}>
              {statuses.map((status) => <button key={status} className="planner-button" aria-pressed={filter === status}
                onClick={() => setFilter(status)}>{statusNames[status][bn ? 1 : 0]}</button>)}
            </div>}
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
                    purchaseGap={purchaseGap(item)}
                    onPurchase={() => openPurchase(item.id)}
                    reservedAmount={(funding.get(item.id)?.reserved ?? 0) / 100}
                    currency={currency}
                    language={language}
                    onEdit={() => openForm(items.find((goal) => goal.id === item.id))}
                    onHistory={(mode) => setHistory({ id: item.id, mode })}
                  />
                ))}
              </div>
            )}
          </section>
            } />
            <Route path="/savings" element={
              <div className="space-y-4">
                {pageHeading(bn ? "সঞ্চয়" : "Savings", bn ? "সঞ্চয় যোগ করুন এবং প্রতিটি লক্ষ্যের ইতিহাস দেখুন।" : "Record contributions and review the history for any goal.")}
                <section className="panel rounded-2xl p-5 sm:p-6">
                  <h2 className="text-lg font-semibold">{bn ? "লক্ষ্য অনুযায়ী সঞ্চয়" : "Savings by goal"}</h2>
                  {linkedGoal && <Link className="dashboard-link mt-2" to="/savings">{bn ? "সব লক্ষ্য দেখুন" : "Show all savings goals"}</Link>}
                  {savingsItems.length ? <ul className="mt-2 divide-y divide-white/10">
                    {savingsItems.map((item) => (
                      <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <div className="min-w-0">
                          <Link to={`/wishlist?goal=${item.id}`} className="dashboard-link break-words">{item.emoji} {item.name}</Link>
                          <p className="mt-1 break-words text-xs text-[#acafc3]">{statusNames[statusOf(item)][bn ? 1 : 0]} · {formatMoney(item.saved)} / {formatMoney(item.price)}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button className="planner-button" onClick={() => setHistory({ id: item.id, mode: "savings" })}>{bn ? "সঞ্চয় ও ইতিহাস" : "Contributions & history"}</button>
                          <Link className="planner-button" to={`/accounts?goal=${item.id}`}>{bn ? "অ্যাকাউন্টের বরাদ্দ" : "Account funding"}</Link>
                        </div>
                      </li>
                    ))}
                  </ul> : <p className="mt-4 text-sm text-[#acafc3]">{t.noResults} <Link className="dashboard-link" to="/wishlist">{t.wishlist}</Link></p>}
                </section>
              </div>
            } />
            <Route path="/accounts" element={<AccountsPage key={linkedGoal?.id ?? "all-accounts"} goalId={linkedGoal?.id} items={items} accounts={accounts} language={language}
              money={formatMoney} onManage={manageAccount} onCreate={(account) => setAccounts((current) => [...current, account])} onRecord={recordTransaction} />} />
            <Route path="/planner" element={<>
              {pageHeading(bn ? "বাজেট পরিকল্পনা" : "Budget planner", bn ? "সক্রিয় লক্ষ্যগুলোর মধ্যে মাসিক বাজেট ভাগ করুন।" : "Split your monthly budget across the goals you’re working toward.")}
              <PlannerPanel workspace={{ ...workspaceData, items: fundedItems }} money={formatMoney} onBudget={setBudget} onChangeGoal={changeGoal} />
            </>} />
            <Route path="/reminders" element={<>
              {pageHeading(bn ? "অনুস্মারক" : "Reminders", bn ? "সঞ্চয়ের অনুস্মারক দেখুন এবং সময় বদলান।" : "See what’s due and manage your savings schedule.")}
              <ReminderPanel workspace={{ ...workspaceData, items: fundedItems }} onChangeGoal={changeGoal} />
            </>} />
            <Route path="/settings" element={<>
              {pageHeading(t.settings, bn ? "ব্যাকআপ ও অ্যাকাউন্ট সিঙ্ক পরিচালনা করুন।" : "Manage your backups and account sync.")}
              <BackupPanel workspace={workspaceData} onRestore={restoreWorkspace} />
              <CloudSync workspace={workspaceData} onRestore={restoreWorkspace} />
            </>} />
            <Route path="*" element={<>
              {pageHeading(notFound, bn ? "এই ঠিকানায় কোনো পৃষ্ঠা নেই।" : "This address doesn’t match a HobbyFund page.")}
              <Link className="dashboard-action" to="/">{t.overview}</Link>
            </>} />
          </Routes>

          <footer className="flex flex-col justify-between gap-3 border-t border-white/[0.07] py-5 text-xs text-[#777b91] sm:flex-row sm:items-center">
            <span>© 2026 HobbyFund · {bn ? "স্বপ্ন দেখুন। সঞ্চয় করুন।" : "Dream it. Save it."}</span>
            {storageError && <p role="alert">{bn ? "পরিবর্তন সংরক্ষণ করা যায়নি। অন্য ট্যাবে পরিবর্তন হলে পৃষ্ঠা রিলোড করুন। সংরক্ষিত তথ্য নষ্ট হলে ব্যাকআপ ফিরিয়ে আনুন।" : "Changes could not be saved. If another tab made changes, reload. If saved data is damaged, restore a backup."}</p>}
          </footer>
        </main>
      </div>

      {purchaseGoal && <CompletePurchase goal={purchaseGoal} due={purchaseDue(purchaseGoal)} accounts={accounts}
        bn={bn} money={formatMoney} onComplete={finishPurchase} onClose={() => setPurchasing(null)} />}
      {history && historyGoal && <GoalHistory key={history.id} item={historyGoal} bengali={bn} money={formatMoney}
        initialMode={history.mode} accountFunding={funding.get(history.id)} onClose={() => setHistory(null)} onUpdate={(update) => changeGoal(history.id, update)} />}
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
                <select className="planner-input" disabled={editing?.status === "purchased"} value={goalStatus} onChange={(event) => setGoalStatus(event.target.value as GoalStatus)}>
                  {statuses.filter((option) => option !== "purchased" || editing?.status === "purchased").map((option) => <option key={option} value={option}>{statusNames[option][bn ? 1 : 0]}</option>)}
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
            <ProductImageField key={editing?.id ?? "new"} link={newLink} image={newImage} onImage={setNewImage} bn={bn} />
            {editing && !!funding.get(editing.id)?.reserved && <p className="mb-4 text-sm text-[#acafc3]">
              {bn ? "মুছতে হলে আগে অ্যাকাউন্টের বরাদ্দ ফেরত দিন।" : "Release the account allocation before deleting this goal."}
            </p>}
            {editing && !funding.get(editing.id)?.reserved && <button type="button" className="mb-4 text-sm text-rose-300" onClick={() => {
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

function WishlistCard({
  item,
  reservedAmount,
  purchaseGap,
  onPurchase,
  currency,
  language,
  onEdit,
  onHistory,
}: {
  item: HobbyItem;
  reservedAmount: number;
  purchaseGap: number;
  onPurchase: () => void;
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
    en: { saved: "Saved", remaining: "remaining", ready: "Fully funded", buy: "View item", high: "High", medium: "Medium", low: "Low" },
    bn: { saved: "জমা", remaining: "বাকি", ready: "পুরো টাকা সঞ্চিত", buy: "আইটেম দেখো", high: "উচ্চ", medium: "মাঝারি", low: "কম" },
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
        {item.image && <img key={item.image} src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full bg-[#111320] object-contain"
          onError={(event) => { event.currentTarget.hidden = true; }} />}
        <span className="absolute left-4 top-4 z-10 rounded-lg border border-white/[0.08] bg-[#10111b]/75 px-2.5 py-1.5 text-[10px] text-[#d0cee1] backdrop-blur">
          {language === "bn" ? categoryNames[item.category] : item.category}
        </span>
        <span
          className={`absolute right-4 top-4 z-10 rounded-lg px-2.5 py-1.5 text-[10px] ${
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
            <h2 className="truncate text-sm font-semibold">{item.name}</h2>
            <p className="mt-1.5 text-xs text-[#9699ab]">
              {labels.saved}: {money(item.saved)}
            </p>
            {reservedAmount > 0 && <p className="mt-1 text-xs text-violet-200">
              {language === "bn" ? "অ্যাকাউন্ট থেকে বরাদ্দ" : "Reserved from accounts"} {money(reservedAmount)}
            </p>}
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
        {statusOf(item) !== "purchased" && <div className="mt-4 space-y-2">
          <p className={purchaseGap === 0 ? "text-sm text-emerald-200" : "text-sm text-[#acafc3]"}>
            {purchaseGap === 0 ? (language === "bn" ? "কিনতে পারবেন" : "You can buy this")
              : (language === "bn" ? `একটি অ্যাকাউন্টে আরও ${money(purchaseGap / 100)} লাগবে` : `${money(purchaseGap / 100)} more needed in one account`)}
          </p>
          {purchaseGap === 0 && <button className="dashboard-action" onClick={onPurchase}>{language === "bn" ? "কেনা সম্পন্ন করুন" : "Mark as purchased"}</button>}
        </div>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="planner-button planner-primary" onClick={() => onHistory("savings")}>{language === "bn" ? "সঞ্চয় যোগ করুন" : "Add savings"}</button>
          <Link className="planner-button" to={`/savings?goal=${item.id}`}>{language === "bn" ? "সঞ্চয়ের ইতিহাস" : "Savings history"}</Link>
          <Link className="planner-button" to={`/accounts?goal=${item.id}`}>{language === "bn" ? "অ্যাকাউন্টের বরাদ্দ" : "Account funding"}</Link>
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
