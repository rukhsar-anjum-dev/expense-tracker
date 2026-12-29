import { CATEGORIES, cleanCategory } from "./utils";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CSV_RISKY = /^[=+\-@\t\r]/; // spreadsheets treat cells starting with these as formulas

export const downloadFile = (name, text, type) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Adds `incoming` items whose key isn't already in `existing`
export const mergeUnique = (existing, incoming, keyOf) => {
  const seen = new Set(existing.map(keyOf));
  const fresh = [];
  for (const item of incoming) {
    const key = keyOf(item);
    if (!seen.has(key)) { seen.add(key); fresh.push(item); }
  }
  return [...existing, ...fresh];
};

/* ---------- Export ---------- */

export const toJSON = (profile, transactions, budgets) =>
  JSON.stringify(
    {
      app: "expense-tracker",
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: { name: profile.name, currency: profile.currency },
      transactions,
      budgets,
    },
    null,
    2
  );

const cell = (value) => {
  let s = String(value);
  if (CSV_RISKY.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCSV = (transactions) => {
  const rows = [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => [t.date, t.type, t.category, t.desc, t.amount]);
  const all = [["Date", "Type", "Category", "Description", "Amount"], ...rows];
  return "\uFEFF" + all.map((r) => r.map(cell).join(",")).join("\r\n"); // BOM helps Excel read UTF-8
};

/* ---------- Import ---------- */

const parseCSV = (text) => {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (text[i + 1] === '"') { value += '"'; i++; } // "" is an escaped quote
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(value); value = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(value); rows.push(row); row = []; value = "";
    } else value += c;
  }
  if (value || row.length) { row.push(value); rows.push(row); }
  return rows;
};

// Returns a safe transaction, or null if the row can't be used
const cleanTransaction = (r) => {
  const type = String(r?.type ?? "").trim().toLowerCase();
  const amount = Math.round(Number(r?.amount) * 100) / 100;
  const date = String(r?.date ?? "").trim();
  if (!["income", "expense"].includes(type)) return null;
  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (!DATE.test(date) || Number.isNaN(new Date(`${date}T00:00`).getTime())) return null;

  const category = cleanCategory(String(r?.category ?? ""), CATEGORIES[type]) || "Other";
  const desc = String(r?.desc ?? r?.description ?? "")
    .replace(/^'(?=[=+\-@\t\r])/, "") // undo the export's formula protection
    .trim()
    .slice(0, 40) || category;
  const id = typeof r?.id === "string" || typeof r?.id === "number" ? r.id : crypto.randomUUID();

  return { id, type, amount, category, desc, date };
};

const cleanBudget = (b) => {
  const limit = Math.round(Number(b?.limit) * 100) / 100;
  const category = b?.category === "all" ? "all" : cleanCategory(String(b?.category ?? ""), CATEGORIES.expense);
  if (!category || !Number.isFinite(limit) || limit <= 0) return null;
  return { id: typeof b.id === "string" ? b.id : crypto.randomUUID(), category, limit };
};

// Reads a .json backup or a .csv file. Throws an Error with a readable message.
export const parseBackup = (fileName, text) => {
  let rawTransactions;
  let rawBudgets = null; // stays null for CSV

  if (fileName.toLowerCase().endsWith(".csv")) {
    const rows = parseCSV(text.replace(/^\uFEFF/, ""));
    const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
    const col = (name) => head.indexOf(name);
    if (["date", "type", "amount"].some((n) => col(n) === -1)) {
      throw new Error("This CSV needs Date, Type and Amount columns.");
    }
    rawTransactions = rows
      .filter((r) => r.some((c) => c.trim()))
      .map((r) => ({
        date: r[col("date")],
        type: r[col("type")],
        category: r[col("category")],
        desc: r[col("description")],
        amount: r[col("amount")],
      }));
  } else {
    let data;
    try { data = JSON.parse(text); } catch { throw new Error("This file is not valid JSON."); }
    rawTransactions = Array.isArray(data) ? data : data?.transactions;
    if (!Array.isArray(rawTransactions)) throw new Error("No transactions list found in this file.");
    if (Array.isArray(data?.budgets)) rawBudgets = data.budgets;
  }

  const valid = rawTransactions.map(cleanTransaction).filter(Boolean);
  const transactions = mergeUnique([], valid, (t) => t.id);
  const budgets = mergeUnique([], (rawBudgets ?? []).map(cleanBudget).filter(Boolean), (b) => b.category);

  if (!transactions.length && !budgets.length) throw new Error("No valid transactions found in this file.");
  return {
    transactions,
    budgets,
    hasBudgets: rawBudgets !== null,
    skipped: rawTransactions.length - valid.length,
  };
};