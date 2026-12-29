import { useState } from "react";
import { Search } from "lucide-react";
import { useProfile } from "../ProfileContext";
import TransactionRow from "./TransactionRow";

const PAGE_SIZE = 10;
const DEFAULTS = { q: "", type: "all", category: "all", sort: "newest" };
const SORTS = {
  newest: (a, b) => b.date.localeCompare(a.date),
  oldest: (a, b) => a.date.localeCompare(b.date),
  highest: (a, b) => b.amount - a.amount,
  lowest: (a, b) => a.amount - b.amount,
};

export default function TransactionList({ transactions, onAdd, onEdit, onDelete }) {
  const { categories } = useProfile();
  const allCategories = [...new Set([...categories.expense, ...categories.income])];
  const [f, setF] = useState(DEFAULTS);
  const [page, setPage] = useState(1);

  const change = (e) => {
    const { name, value } = e.target;
    setF({ ...f, [name]: value, ...(name === "type" && { category: "all" }) });
    setPage(1);
  };
  const clear = () => { setF(DEFAULTS); setPage(1); };

  const q = f.q.trim().toLowerCase();
  const items = transactions
    .filter((t) =>
      (f.type === "all" || t.type === f.type) &&
      (f.category === "all" || t.category === f.category) &&
      (!q || t.desc.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
    )
    .sort(SORTS[f.sort]);

  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const visible = items.slice(start, start + PAGE_SIZE);

  const empty = transactions.length === 0
    ? { text: "No transactions yet. Add your first one to get started.", label: "Add transaction", action: onAdd }
    : { text: "No transactions match your search or filters.", label: "Clear filters", action: clear };

  return (
    <section className="card">
      <div className="history-head">
        <h2>History</h2>
      </div>

      <div className="toolbar">
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <input type="search" name="q" value={f.q} onChange={change}
            placeholder="Search transactions" aria-label="Search transactions" />
        </label>
        <select name="type" value={f.type} onChange={change} aria-label="Filter by type">
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select name="category" value={f.category} onChange={change} aria-label="Filter by category">
          <option value="all">All categories</option>
          {(categories[f.type] ?? allCategories).map((c) => <option key={c}>{c}</option>)}
        </select>
        <select name="sort" value={f.sort} onChange={change} aria-label="Sort by">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="highest">Highest amount</option>
          <option value="lowest">Lowest amount</option>
        </select>
      </div>

      <ul>
        {visible.length ? (
          visible.map((t) => (
            <TransactionRow key={t.id} t={t} onEdit={onEdit} onDelete={onDelete} />
          ))
        ) : (
          <li className="empty">
            <p>{empty.text}</p>
            <button className="btn ghost" onClick={empty.action}>{empty.label}</button>
          </li>
        )}
      </ul>

      {items.length > PAGE_SIZE && (
        <nav className="pager" aria-label="Pagination">
          <small>{start + 1}-{start + visible.length} of {items.length}</small>
          <div>
            <button className="btn ghost" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
            <span>Page {current} of {pages}</span>
            <button className="btn ghost" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
          </div>
        </nav>
      )}
    </section>
  );
}