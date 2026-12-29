import { Pencil, Trash2 } from "lucide-react";
import { colorOf, fmtDate } from "../utils";
import { useProfile } from "../ProfileContext";

export default function TransactionRow({ t, onEdit, onDelete }) {
  const { money } = useProfile();

  return (
    <li className={onEdit ? "row" : "row row-compact"}>
      <span className="badge" style={{ "--bc": colorOf(t.category) }}>{t.category[0]}</span>
      <div className="info">
        <strong>{t.desc}</strong>
        <small>{t.category} · {fmtDate(t.date)}</small>
      </div>
      <b className={`amt ${t.type}`}>{t.type === "income" ? "+" : "−"}{money(t.amount)}</b>
      {onEdit && (
        <div className="actions">
          <button className="icon" aria-label={`Edit ${t.desc}`} title="Edit" onClick={() => onEdit(t)}><Pencil size={16} /></button>
          <button className="icon del" aria-label={`Delete ${t.desc}`} title="Delete" onClick={() => onDelete(t)}><Trash2 size={16} /></button>
        </div>
      )}
    </li>
  );
}