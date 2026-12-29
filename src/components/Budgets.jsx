import { useState } from "react";
import { Pencil, Plus, TriangleAlert } from "lucide-react";
import { NEW_CATEGORY, cleanCategory, colorOf, budgetStatus } from "../utils";
import { useProfile } from "../ProfileContext";
import Modal from "./Modal";
import ConfirmDialog from "./ConfirmDialog";
import CategoryField from "./CategoryField";

const CHIP = { ok: "On track", near: "Near limit", over: "Over budget" };
const name = (b) => (b.derived ? "Total" : b.category === "all" ? "Overall" : b.category);
const percent = (b) => Math.round(b.ratio * 100);
const sum = (list, key) => list.reduce((s, b) => s + b[key], 0);

function BudgetForm({ editing, options, known, taken, defaultLimit, check, onSave, onDelete, onCancel }) {
  const [form, setForm] = useState({
    category: editing?.category ?? options[0] ?? NEW_CATEGORY,
    limit: editing?.limit ?? defaultLimit,
  });
  const [newName, setNewName] = useState("");
  const [errors, setErrors] = useState({});

  const submit = (e) => {
    e.preventDefault();
    const limit = parseFloat(form.limit);
    const found = {};

    let category = form.category;
    if (category === NEW_CATEGORY) {
      category = cleanCategory(newName, known);
      if (!category) found.category = "Enter a valid category name.";
    }
    if (category && taken.includes(category)) found.category = `You already have a budget for ${category}.`;
    if (!(limit > 0)) found.limit = "Enter a limit greater than 0.";
    if (!found.category && !found.limit) {
      const problem = check(category, limit);
      if (problem) found.limit = problem;
    }

    setErrors(found);
    if (Object.keys(found).length) return;
    onSave({ category, limit });
  };

  return (
    <form onSubmit={submit} noValidate>
      <CategoryField
        value={form.category}
        options={options}
        allowNew={!options.includes("all")}
        newName={newName}
        error={errors.category}
        onChange={(category) => { setForm({ ...form, category }); setErrors({ ...errors, category: "" }); }}
        onNewName={(value) => { setNewName(value); setErrors({ ...errors, category: "" }); }}
      />

      <label>Monthly limit
        <input type="number" min="0.01" step="0.01" placeholder="0.00" data-autofocus
               aria-invalid={!!errors.limit} value={form.limit}
               onChange={(e) => { setForm({ ...form, limit: e.target.value }); setErrors({ ...errors, limit: "" }); }} />
        {errors.limit && <span className="error" role="alert">{errors.limit}</span>}
      </label>

      <div className="dialog-actions">
        {editing && <button type="button" className="btn ghost remove" onClick={onDelete}>Delete</button>}
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn primary">{editing ? "Save changes" : "Add budget"}</button>
      </div>
    </form>
  );
}

export default function Budgets({ progress, setBudgets, notify }) {
  const { money, categories: known } = useProfile();
  const [modal, setModal] = useState(null); // null, "new", "total", or the budget being edited
  const [confirm, setConfirm] = useState(null);
  const editing = modal && modal !== "new" && modal !== "total" ? modal : null;

  const overall = progress.find((b) => b.category === "all");
  const catBudgets = progress.filter((b) => b.category !== "all");
  const categoryTotal = sum(catBudgets, "limit");

  const free = known.expense.filter((c) => !catBudgets.some((b) => b.category === c));
  const taken = catBudgets.filter((b) => b.id !== editing?.id).map((b) => b.category);
  const options =
    modal === "total" || editing?.category === "all" ? ["all"]
    : editing ? [editing.category, ...free]
    : free;

  // Returns an error message, or "" when the budget is allowed
  const check = (category, limit) => {
    const others = progress.filter((b) => b.id !== editing?.id); // everything except the one being edited
    const overallLimit =
      category === "all" ? limit : others.find((b) => b.category === "all")?.limit;
    if (overallLimit === undefined) return ""; // no overall budget, so nothing to compare with

    const othersTotal = others
      .filter((b) => b.category !== "all")
      .reduce((s, b) => s + b.limit, 0);
    const total = category === "all" ? othersTotal : othersTotal + limit;
    if (total <= overallLimit) return "";

    return category === "all"
      ? `Your category budgets already add up to ${money(total)}. Set the overall budget to at least that.`
      : `Category budgets would add up to ${money(total)}, more than your overall budget of ${money(overallLimit)}. You can use up to ${money(overallLimit - othersTotal)} here.`;
  };

  const save = ({ category, limit }) => {
    setBudgets((prev) =>
      editing
        ? prev.map((b) => (b.id === editing.id ? { ...b, category, limit } : b))
        : [...prev, { id: crypto.randomUUID(), category, limit }]
    );
    notify(editing ? "Budget updated" : "Budget added");
    setModal(null);
  };

  const remove = () => {
    setBudgets((prev) => prev.filter((b) => b.id !== editing.id));
    notify("Budget deleted");
    setModal(null);
  };

  const askSwitch = () =>
    setConfirm({
      title: "Switch to category budgets?",
      body: `Your ${money(overall.limit)} overall budget will be removed. Your category budgets stay, and the total is calculated from them.`,
      actions: [{
        label: "Switch",
        run: () => {
          setBudgets((prev) => prev.filter((b) => b.category !== "all"));
          notify("Overall budget removed");
        },
      }],
    });

  // Without an overall budget, show a read-only total made from the category budgets
  let derived = null;
  if (!overall && catBudgets.length) {
    const spent = sum(catBudgets, "spent");
    const ratio = spent / categoryTotal;
    derived = { id: "total", derived: true, category: "total", limit: categoryTotal, spent, ratio, status: budgetStatus(ratio) };
  }
  const cards = derived
    ? [derived, ...catBudgets]
    : [...progress].sort((a, b) => (b.category === "all") - (a.category === "all")); // overall first

  return (
    <>
      <div className="budget-bar">
        <p>{new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
        <div className="seg" role="group" aria-label="Budget type">
          <button aria-pressed={!overall} onClick={() => overall && askSwitch()}>By category</button>
          <button aria-pressed={!!overall} onClick={() => !overall && setModal("total")}>One total</button>
        </div>
        {progress.length > 0 && (
          <button className="btn primary" onClick={() => setModal("new")}>
            <Plus size={18} /> Add budget
          </button>
        )}
      </div>
      <p className="hint budget-note">
        {overall
          ? "Set one monthly limit, then divide it between categories."
          : "Your total is calculated from your category budgets."}
      </p>

      {progress.length ? (
        <div className="budget-grid">
          {cards.map((b) => {
            const pct = percent(b);
            const left = b.limit - b.spent;
            const dot = b.derived || b.category === "all" ? "var(--primary)" : colorOf(b.category);
            return (
              <article key={b.id} className="card budget" data-status={b.status}>
                <div className="budget-head">
                  <h2>
                    <i className="dot" style={{ background: dot }} />
                    {name(b)}
                  </h2>
                  <span className="chip">{CHIP[b.status]}</span>
                </div>

                <div className="budget-amounts">
                  <strong>{money(b.spent)}</strong>
                  <span>of {money(b.limit)} · {pct}%</span>
                </div>

                <div className="meter" role="progressbar" aria-label={`${name(b)} budget used`}
                     aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, pct)}
                     aria-valuetext={`${pct}% used`}>
                  <i style={{ width: `${Math.min(100, pct)}%` }} />
                </div>

                {b.category === "all" && categoryTotal > 0 && (
                  <small className={categoryTotal > b.limit ? "hint over" : "hint"}>
                    {categoryTotal > b.limit
                      ? `Category budgets add up to ${money(categoryTotal)}, more than this limit.`
                      : `${money(categoryTotal)} allocated to categories, ${money(b.limit - categoryTotal)} unassigned.`}
                  </small>
                )}

                <div className="budget-foot">
                  <small>{left < 0 ? `Over by ${money(-left)}` : `${money(left)} left`}</small>
                  {b.derived ? (
                    <span className="hint">Sum of category budgets</span>
                  ) : (
                    <button className="icon" aria-label={`Edit ${name(b)} budget`} title="Edit" onClick={() => setModal(b)}>
                      <Pencil size={16} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="card">
          <div className="empty">
            <p>No budgets yet. Set a monthly limit to keep your spending on track.</p>
            <button className="btn primary" onClick={() => setModal("new")}>
              <Plus size={18} /> Add budget
            </button>
          </div>
        </section>
      )}

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={editing ? "Edit budget" : modal === "total" ? "Set total budget" : "Add budget"}
      >
        <BudgetForm
          editing={editing}
          options={options}
          known={known.expense}
          taken={taken}
          defaultLimit={modal === "total" ? categoryTotal || "" : ""}
          check={check}
          onSave={save}
          onDelete={remove}
          onCancel={() => setModal(null)}
        />
      </Modal>

      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}

// Shown on the Dashboard only when a budget is near or over its limit
export function BudgetAlerts({ progress, onView }) {
  const { money } = useProfile();
  const alerts = progress
    .filter((b) => b.status !== "ok")
    .sort((a, b) => b.ratio - a.ratio);
  if (!alerts.length) return null;

  const shown = alerts.slice(0, 2);
  const extra = alerts.length - shown.length;

  return (
    <section className="alerts" aria-label="Budget alerts">
      {shown.map((b) => (
        <button key={b.id} className="alert" data-status={b.status} onClick={onView}>
          <TriangleAlert size={18} aria-hidden="true" />
          <span>
            {name(b)} budget: {b.status === "over" ? `over by ${money(b.spent - b.limit)}` : `${percent(b)}% used`}
          </span>
          <span className="alert-go">View</span>
        </button>
      ))}
      {extra > 0 && (
        <button className="alert-more" onClick={onView}>
          +{extra} more budget{extra > 1 ? "s" : ""} need attention
        </button>
      )}
    </section>
  );
}