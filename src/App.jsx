import { useState, useEffect, useMemo } from "react";
import { Wallet, LayoutDashboard, ArrowLeftRight, PiggyBank, Activity, Settings as SettingsIcon, Sun, Moon, Plus } from "lucide-react";
import Modal from "./components/Modal";
import useLocalStorage from "./hooks/useLocalStorage";
import { ProfileContext } from "./ProfileContext";
import { makeMoney, budgetProgress, monthKey, comparePeriods, buildCategories } from "./utils";
import Onboarding from "./components/Onboarding";
import SummaryCards from "./components/SummaryCards";
import Chart from "./components/Chart";
import TransactionForm from "./components/TransactionForm";
import Breakdown from "./components/Breakdown";
import TransactionList from "./components/TransactionList";
import ConfirmDialog from "./components/ConfirmDialog";
import RecentTransactions from "./components/RecentTransactions";
import Insights from "./components/Insights";
import Budgets, { BudgetAlerts } from "./components/Budgets";
import Analytics from "./components/Analytics";
import Settings from "./components/Settings";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "transactions", label: "Transactions", icon: ArrowLeftRight },
  { id: "budgets", label: "Budgets", icon: PiggyBank },
  { id: "analytics", label: "Analytics", icon: Activity },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

function Tracker({ profile, manage }) {
  const [transactions, setTransactions] = useLocalStorage(`ft:${profile.id}:transactions`, []);
  const [budgets, setBudgets] = useLocalStorage(`ft:${profile.id}:budgets`, []);
  const money = useMemo(() => makeMoney(profile.currency), [profile.currency]);
  const categories = useMemo(() => buildCategories(transactions, budgets), [transactions, budgets]);
  const ctx = useMemo(() => ({ profile, money, categories }), [profile, money, categories]);
  const [theme, setTheme] = useLocalStorage("theme", "light");
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [view, setView] = useState("dashboard");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Toast disappears after 3 seconds. A new object each time restarts the timer.
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(id);
  }, [toast]);

  // Browser tab title follows the current screen
  useEffect(() => {
    document.title = `${NAV.find((n) => n.id === view).label} · ExpenseTracker`;
  }, [view]);

  const sum = (type) =>
    transactions.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);
  const income = sum("income");
  const progress = budgetProgress(budgets, transactions);
  const expense = sum("expense");

  const startAdd = () => { setEditing(null); setShowForm(true); };
  const startEdit = (t) => { setEditing(t); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditing(null); };
  const notify = (text) => setToast({ text });

  const saveTransaction = (data) => {
    setTransactions((prev) =>
      editing
        ? prev.map((t) => (t.id === editing.id ? { ...t, ...data } : t))
        : [...prev, { id: crypto.randomUUID(), ...data }]
    );
    notify(editing ? "Transaction updated" : "Transaction added");
    closeForm();
  };

  const askDelete = (t) =>
    setConfirm({
      title: "Delete transaction?",
      body: `"${t.desc}" (${ctx.money(t.amount)}) will be removed permanently.`,
      actions: [{
        label: "Delete",
        danger: true,
        run: () => {
          setTransactions((prev) => prev.filter((x) => x.id !== t.id));
          notify("Transaction deleted");
        },
      }],
    });

  const [title, subtitle] = {
    dashboard: [`${greeting()}, ${profile.name}`, "Here is your financial overview."],
    transactions: ["Transactions", "Add, edit and review your income and expenses."],
    budgets: ["Budgets", "Set monthly limits and track your spending against them."],
    analytics: ["Analytics", "See where your money goes and how it changes over time."],
    settings: ["Settings", "Manage your profile, preferences and data."],
  }[view];

  return (
    <ProfileContext.Provider value={ctx}>
      <div className="app">
        <a className="skip" href="#main">Skip to content</a>
        <aside className="sidebar">
          <div className="brand">
            <span className="logo"><Wallet size={18} /></span> ExpenseTracker
          </div>
          <nav aria-label="Main">
            {NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setView(id)}
                aria-current={view === id ? "page" : undefined}
              >
                <Icon size={18} /> {label}
              </button>
            ))}
          </nav>
          <div className="profile-chip">
            <span className="avatar" aria-hidden="true">{profile.name[0].toUpperCase()}</span>
            <div>
              <strong>{profile.name}</strong>
              <small>{profile.currency}</small>
            </div>
          </div>
          <button className="theme-btn" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
        </aside>

        <main className="main" id="main" tabIndex={-1}>
          <header className="page-head">
            <div>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
            <button className="btn primary" onClick={startAdd}>
              <Plus size={18} /> Add transaction
            </button>
          </header>

          {view === "dashboard" && (
            <>
              <BudgetAlerts progress={progress} onView={() => setView("budgets")} />
              <SummaryCards income={income} expense={expense} />
              <section className="analytics">
                <Chart transactions={transactions} />
                <Breakdown transactions={transactions} />
              </section>
              <section className="analytics">
                <RecentTransactions
                  transactions={transactions}
                  onViewAll={() => setView("transactions")}
                />
                <Insights {...comparePeriods(transactions, monthKey())} />
              </section>
            </>
          )}

          {view === "transactions" && (
            <TransactionList
              transactions={transactions}
              onAdd={startAdd}
              onEdit={startEdit}
              onDelete={askDelete}
            />
          )}
          {view === "budgets" && <Budgets progress={progress} setBudgets={setBudgets} notify={notify} />}
          {view === "analytics" && <Analytics transactions={transactions} />}
          {view === "settings" && (
            <Settings
              profile={profile} manage={manage} theme={theme} setTheme={setTheme}
              transactions={transactions} setTransactions={setTransactions}
              budgets={budgets} setBudgets={setBudgets}
            />
          )}
        </main>

        <Modal open={showForm} onClose={closeForm} title={editing ? "Edit transaction" : "Add transaction"}>
          <TransactionForm editing={editing} onSave={saveTransaction} onCancel={closeForm} />
        </Modal>

        <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />

        <div className="toast-region" role="status">
          {toast && <p className="toast">{toast.text}</p>}
        </div>
      </div>
    </ProfileContext.Provider>
  );
}


export default function App() {
  const [profiles, setProfiles] = useLocalStorage("ft:profiles", []);
  const [activeId, setActiveId] = useLocalStorage("ft:activeProfile", null);
  const [adding, setAdding] = useState(false);
  const profile = profiles.find((p) => p.id === activeId);

  const createProfile = ({ name, currency }) => {
    const id = crypto.randomUUID();

    // Move existing data into the first profile so nothing is lost
    const legacy = localStorage.getItem("transactions");
    if (legacy && profiles.length === 0) {
      localStorage.setItem(`ft:${id}:transactions`, legacy);
      localStorage.removeItem("transactions");
    }

    setProfiles((prev) => [...prev, { id, name, currency, createdAt: new Date().toISOString() }]);
    setActiveId(id);
    setAdding(false);
  };

  const manage = {
    list: profiles,
    update: (patch) =>
      setProfiles((prev) => prev.map((p) => (p.id === activeId ? { ...p, ...patch } : p))),
    switchTo: setActiveId,
    add: () => setAdding(true),
    remove: (id) => {
      if (id === activeId) return; // the active profile can't be deleted
      ["transactions", "budgets"].forEach((k) => localStorage.removeItem(`ft:${id}:${k}`));
      setProfiles((prev) => prev.filter((p) => p.id !== id));
    },
  };

  if (!profile || adding) {
    return <Onboarding onCreate={createProfile} onCancel={profile ? () => setAdding(false) : undefined} />;
  }
  return <Tracker key={profile.id} profile={profile} manage={manage} />;
}