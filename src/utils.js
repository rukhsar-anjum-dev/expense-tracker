export const CATEGORIES = {
  income: ["Salary", "Freelance", "Other"],
  expense: ["Food", "Transport", "Shopping", "Bills", "Entertainment", "Other"]
};

export const CURRENCIES = [
  { code: "INR", name: "Indian Rupee", locale: "en-IN" },
  { code: "USD", name: "US Dollar", locale: "en-US" },
  { code: "EUR", name: "Euro", locale: "en-IE" },
  { code: "GBP", name: "British Pound", locale: "en-GB" },
  { code: "AED", name: "UAE Dirham", locale: "en-AE" },
];

export const makeMoney = (code = "INR") => {
  const { locale } = CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
  const f = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return (n) => f.format(Number(n));
};

export const money = makeMoney("INR"); // old default, so unchanged files keep working

export const fmtDate = (d) =>
  new Date(d + "T00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export const today = () => new Date().toLocaleDateString("en-CA");

export const COLORS = {
  Food: "#f59e0b", Transport: "#8b5cf6", Shopping: "#ec4899", Bills: "#3b82f6",
  Entertainment: "#14b8a6", Other: "#64748b", Salary: "#10b981", Freelance: "#06b6d4"
};

// "2026-12" for this month; offset -1 gives the previous one. `from` lets you start from another date.
export const monthKey = (offset = 0, from = new Date()) => {
  const d = new Date(from);
  d.setDate(1); // avoids overflow
  d.setMonth(d.getMonth() + offset);
  return d.toLocaleDateString("en-CA").slice(0, 7);
};

export const monthName = (key) =>
  new Date(`${key}-01T00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export const total = (list, type) =>
  list.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);

// Transactions in a month ("2026-12") or a year ("2026").
// `through` cuts the period at a point inside it: "17" for a month, "12-17" for a year.
const within = (list, prefix, through) =>
  list.filter(
    (t) => t.date.startsWith(prefix) && (!through || t.date.slice(prefix.length + 1) <= through)
  );

// The period, the one before it, and the words to describe both
export const comparePeriods = (list, prefix) => {
  const isYear = prefix.length === 4;
  const unit = isYear ? "year" : "month";
  const running = today().startsWith(prefix);
  const before = isYear ? String(Number(prefix) - 1) : monthKey(-1, new Date(`${prefix}-01T00:00`));
  const beforeStart = isYear ? `${before}-01-01` : `${before}-01`;
  const comparable = list.some((t) => t.date <= beforeStart);

  return {
    current: within(list, prefix),
    previous: within(list, before, running ? today().slice(prefix.length + 1) : undefined),
    comparable,
    label: running ? `this ${unit}` : `in ${isYear ? prefix : monthName(prefix)}`,
    previousLabel: running ? `at this point last ${unit}` : `in the previous ${unit}`,
  };
};

export const NEAR_LIMIT = 0.8;
export const budgetStatus = (ratio) => (ratio > 1 ? "over" : ratio >= NEAR_LIMIT ? "near" : "ok");

// Adds spent, ratio and status to each budget, using this month's expenses
export const budgetProgress = (budgets, transactions) => {
  const month = monthKey();
  const spentIn = (category) =>
    transactions
      .filter((t) =>
        t.type === "expense" &&
        t.date.startsWith(month) &&
        (category === "all" || t.category === category)
      )
      .reduce((s, t) => s + t.amount, 0);

  return budgets.map((b) => {
    const spent = spentIn(b.category);
    const ratio = spent / b.limit;
    const status = budgetStatus(ratio);
    return { ...b, spent, ratio, status };
  });
};

export const NEW_CATEGORY = "+ New category"; // value of the dropdown option that opens the text box

// "  pets " becomes "Pets". Reuses an existing name that matches ignoring case. Returns "" if unusable.
export const cleanCategory = (name, existing) => {
  const text = name.trim().replace(/\s+/g, " ").slice(0, 20).trim();
  if (!text || ["all", NEW_CATEGORY.toLowerCase()].includes(text.toLowerCase())) return "";
  return existing.find((c) => c.toLowerCase() === text.toLowerCase()) ?? text[0].toUpperCase() + text.slice(1);
};

// Colours for custom categories, picked from the name so a category always gets the same one
const PALETTE = ["#84cc16", "#f43f5e", "#0ea5e9", "#a8a29e", "#6366f1", "#d946ef", "#ea580c", "#22c55e"];
export const colorOf = (name) => {
  if (Object.hasOwn(COLORS, name)) return COLORS[name];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
};

// The built-in categories plus any custom ones used by transactions or budgets ("Other" stays last)
export const buildCategories = (transactions, budgets) => {
  const lists = {};
  for (const type of ["income", "expense"]) {
    const used = transactions.filter((t) => t.type === type).map((t) => t.category);
    if (type === "expense") used.push(...budgets.map((b) => b.category).filter((c) => c !== "all"));
    const custom = [...new Set(used)]
      .filter((c) => !CATEGORIES[type].includes(c))
      .sort((a, b) => a.localeCompare(b));
    lists[type] = [...CATEGORIES[type].filter((c) => c !== "Other"), ...custom, "Other"];
  }
  return lists;
};