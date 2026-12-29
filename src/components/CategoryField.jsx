import { NEW_CATEGORY } from "../utils";

// A category dropdown whose last option, "+ New category…", reveals a text box
export default function CategoryField({ value, options, allowNew = true, newName, onChange, onNewName, error }) {
  return (
    <>
      <label>Category
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((c) => (
            <option key={c} value={c}>{c === "all" ? "Overall monthly budget" : c}</option>
          ))}
          {allowNew && <option value={NEW_CATEGORY}>+ New category…</option>}
        </select>
      </label>

      {value === NEW_CATEGORY && (
        <label>New category name
          <input value={newName} maxLength={20} placeholder="e.g. Pets" autoFocus
                 aria-invalid={!!error} onChange={(e) => onNewName(e.target.value)} />
          {error && <span className="error" role="alert">{error}</span>}
        </label>
      )}
    </>
  );
}