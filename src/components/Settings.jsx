import { useState, useRef } from "react";
import { Download, Upload, Trash2, UserPlus } from "lucide-react";
import { CURRENCIES, today } from "../utils";
import { downloadFile, toJSON, toCSV, parseBackup, mergeUnique } from "../backup";
import ConfirmDialog from "./ConfirmDialog";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function Settings({
  profile, manage, theme, setTheme,
  transactions, setTransactions, budgets, setBudgets,
}) {
  const [name, setName] = useState(profile.name);
  const [currency, setCurrency] = useState(profile.currency);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null); // { text, failed? }
  const [confirm, setConfirm] = useState(null); // { title, body, actions }
  const fileRef = useRef(null);

  const slug = profile.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "profile";
  const fileName = (ext) => `expense-tracker-${slug}-${today()}.${ext}`;

  const saveProfile = (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Please enter your name.");
    manage.update({ name: name.trim(), currency });
    setNotice({ text: "Profile saved." });
  };

  const exportJSON = () => {
    downloadFile(fileName("json"), toJSON(profile, transactions, budgets), "application/json");
    setNotice({ text: "Backup downloaded." });
  };

  const exportCSV = () => {
    downloadFile(fileName("csv"), toCSV(transactions), "text/csv;charset=utf-8");
    setNotice({ text: "CSV downloaded." });
  };

  const applyImport = (found, replace) => {
    const merged = replace
      ? found.transactions
      : mergeUnique(transactions, found.transactions, (t) => t.id);
    setTransactions(merged);
    if (found.hasBudgets) {
      setBudgets(replace ? found.budgets : mergeUnique(budgets, found.budgets, (b) => b.category));
    }
    const added = replace ? merged.length : merged.length - transactions.length;
    setNotice({
      text: `Imported ${plural(added, "transaction")}${found.skipped ? `, skipped ${found.skipped} invalid` : ""}.`,
    });
  };

  const onFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // let pick the same file again
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("This file is too large (limit 2 MB).");
      const found = parseBackup(file.name, await file.text());
      setNotice(null);
      setConfirm({
        title: "Import data",
        body:
          `Found ${plural(found.transactions.length, "transaction")}` +
          `${found.hasBudgets ? ` and ${plural(found.budgets.length, "budget")}` : ""} in ${file.name}` +
          `${found.skipped ? `, plus ${plural(found.skipped, "invalid row")} that will be skipped` : ""}. ` +
          "Add them to your current data, or replace it? Adding skips transactions that already exist " +
          "(matched by ID). CSV rows are always added as new.",
        actions: [
          { label: "Replace current data", danger: true, run: () => applyImport(found, true) },
          { label: "Add to current data", run: () => applyImport(found, false) },
        ],
      });
    } catch (err) {
      setNotice({ text: err.message, failed: true });
    }
  };

  const eraseAll = () => {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("ft:") || k === "theme" || k === "transactions")
      .forEach((k) => localStorage.removeItem(k));
    location.reload();
  };

  const askReset = () =>
    setConfirm({
      title: "Reset this profile's data?",
      body: `All transactions and budgets for ${profile.name} will be permanently deleted. Your profile stays. Export a backup first if you might need this data.`,
      actions: [{
        label: "Reset data", danger: true,
        run: () => { setTransactions([]); setBudgets([]); setNotice({ text: "This profile's data was reset." }); },
      }],
    });

  const askErase = () =>
    setConfirm({
      title: "Erase all app data?",
      body: "This deletes every profile, with all its transactions and budgets, from this browser and returns to the welcome screen. It cannot be undone.",
      actions: [{ label: "Erase everything", danger: true, run: eraseAll }],
    });

  const askDelete = (p) =>
    setConfirm({
      title: `Delete profile "${p.name}"?`,
      body: "Its transactions and budgets will be permanently deleted from this browser.",
      actions: [{ label: "Delete profile", danger: true, run: () => manage.remove(p.id) }],
    });

  return (
    <div className="settings">
      {notice && (
        <p className={notice.failed ? "notice failed" : "notice"} role={notice.failed ? "alert" : "status"}>
          {notice.text}
        </p>
      )}

      <form className="card" onSubmit={saveProfile} noValidate>
        <h2>Profile</h2>
        <label>Name
          <input value={name} maxLength={30} aria-invalid={!!error}
                 onChange={(e) => { setName(e.target.value); setError(""); }} />
          {error && <span className="error" role="alert">{error}</span>}
        </label>
        <label>Currency
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} - {c.name}</option>)}
          </select>
          <small className="hint">Only changes how amounts are shown. Existing values are not converted.</small>
        </label>
        <small className="hint">Profile ID: <code>{profile.id}</code></small>
        <button className="btn primary">Save profile</button>
      </form>

      <section className="card">
        <h2>Appearance</h2>
        <div className="seg" role="group" aria-label="Theme">
          {[["light", "Light"], ["dark", "Dark"]].map(([id, text]) => (
            <button key={id} aria-pressed={theme === id} onClick={() => setTheme(id)}>{text}</button>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="history-head">
          <h2>Profiles</h2>
          <button className="btn ghost" onClick={manage.add}><UserPlus size={16} /> Add profile</button>
        </div>
        <ul>
          {manage.list.map((p) => (
            <li className="profile-row" key={p.id}>
              <span className="avatar" aria-hidden="true">{p.name[0].toUpperCase()}</span>
              <div className="info">
                <strong>{p.name}</strong>
                <small>{p.currency}</small>
              </div>
              {p.id === profile.id ? (
                <span className="chip active">Active</span>
              ) : (
                <div className="actions">
                  <button className="btn ghost" onClick={() => manage.switchTo(p.id)}>Switch</button>
                  <button className="icon del" aria-label={`Delete profile ${p.name}`} title="Delete" onClick={() => askDelete(p)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Your data</h2>
        <p className="hint">Everything is stored only in this browser. Export a backup to keep it safe or to move it to another device.</p>
        <div className="btn-row">
          <button className="btn ghost" onClick={exportJSON}><Download size={16} /> Export JSON</button>
          <button className="btn ghost" onClick={exportCSV} disabled={!transactions.length}><Download size={16} /> Export CSV</button>
          <button className="btn ghost" onClick={() => fileRef.current.click()}><Upload size={16} /> Import</button>
          <input ref={fileRef} type="file" accept=".json,.csv" hidden onChange={onFile} />
        </div>
        <small className="hint">JSON includes transactions and budgets. CSV has transactions only: Date, Type, Category, Description, Amount.</small>
      </section>

      <section className="card danger-zone">
        <h2>Danger zone</h2>
        <div className="danger-row">
          <div>
            <strong>Reset this profile's data</strong>
            <small>Deletes all transactions and budgets for {profile.name}.</small>
          </div>
          <button className="btn ghost" onClick={askReset}>Reset data</button>
        </div>
        <div className="danger-row">
          <div>
            <strong>Erase all app data</strong>
            <small>Deletes every profile and returns to the welcome screen.</small>
          </div>
          <button className="btn danger" onClick={askErase}>Erase everything</button>
        </div>
      </section>

      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}