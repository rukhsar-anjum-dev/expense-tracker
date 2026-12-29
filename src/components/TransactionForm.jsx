import { useState } from "react";
import { CATEGORIES, NEW_CATEGORY, cleanCategory, today } from "../utils";
import { useProfile } from "../ProfileContext";
import CategoryField from "./CategoryField";

const blank = () => ({
  type: "income",
  amount: "",
  category: CATEGORIES.income[0],
  desc: "",
  date: today()
});

export default function TransactionForm({ editing, onSave, onCancel }) {
  const { categories } = useProfile();
  const [form, setForm] = useState(editing ?? blank());
  const [newName, setNewName] = useState("");
  const [errors, setErrors] = useState({});

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };
  const changeType = (type) => setForm({ ...form, type, category: categories[type][0] });

  const submit = (e) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    const found = {};

    let category = form.category;
    if (category === NEW_CATEGORY) {
      category = cleanCategory(newName, categories[form.type]);
      if (!category) found.category = "Enter a valid category name.";
    }
    if (!(amount > 0)) found.amount = "Enter an amount greater than 0.";
    if (!form.desc.trim()) found.desc = "Add a short description.";
    if (!form.date) found.date = "Pick a date.";

    setErrors(found);
    if (Object.keys(found).length) return;
    onSave({ ...form, category, amount, desc: form.desc.trim() });
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="toggle">
        {["income", "expense"].map((t) => (
          <label key={t}>
            <input type="radio" name="type" checked={form.type === t} onChange={() => changeType(t)} />
            <span>{t === "income" ? "Income" : "Expense"}</span>
          </label>
        ))}
      </div>

      <label>Amount
        <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00"
               data-autofocus aria-invalid={!!errors.amount}
               value={form.amount} onChange={change} />
        {errors.amount && <span className="error" role="alert">{errors.amount}</span>}
      </label>

      <CategoryField
        value={form.category}
        options={categories[form.type]}
        newName={newName}
        error={errors.category}
        onChange={(category) => { setForm({ ...form, category }); setErrors({ ...errors, category: "" }); }}
        onNewName={(value) => { setNewName(value); setErrors({ ...errors, category: "" }); }}
      />

      <label>Description
        <input name="desc" maxLength={40} placeholder="What is this for?"
               aria-invalid={!!errors.desc} value={form.desc} onChange={change} />
        {errors.desc && <span className="error" role="alert">{errors.desc}</span>}
      </label>

      <label>Date
        <input type="date" name="date" aria-invalid={!!errors.date}
               value={form.date} onChange={change} />
        {errors.date && <span className="error" role="alert">{errors.date}</span>}
      </label>

      <div className="dialog-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn primary">{editing ? "Save changes" : "Add transaction"}</button>
      </div>
    </form>
  );
}