import { useState } from "react";
import { Wallet } from "lucide-react";
import { CURRENCIES } from "../utils";

export default function Onboarding({ onCreate, onCancel }) {
    const [name, setName] = useState("");
    const [currency, setCurrency] = useState("INR");
    const [error, setError] = useState("");

    const submit = (e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Please enter your name.");
        onCreate({ name: name.trim(), currency });
    };

    return (
        <main className="welcome">
            <form className="card" onSubmit={submit} noValidate>
                <div className="brand">
                    <span className="logo"><Wallet size={18} /></span> ExpenseTracker
                </div>
                <div>
                    <h1>{onCancel ? "New profile" : "Welcome"}</h1>
                    <p>
                        {onCancel
                            ? "Each profile keeps its own transactions and budgets."
                            : "Set up your personal finance space. Your data stays on this device."}
                    </p>
                </div>

                <label>
                    Your name
                    <input
                        value={name}
                        maxLength={30}
                        autoFocus
                        placeholder="Enter your name"
                        aria-invalid={!!error}
                        aria-describedby={error ? "name-error" : undefined}
                        onChange={(e) => { setName(e.target.value); setError(""); }}
                    />
                    {error && <span id="name-error" className="error" role="alert">{error}</span>}
                </label>

                <label>
                    Preferred currency
                    <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                        {CURRENCIES.map((c) => (
                            <option key={c.code} value={c.code}>{c.code} - {c.name}</option>
                        ))}
                    </select>
                </label>

                {onCancel ? (
                    <div className="dialog-actions">
                        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
                        <button className="btn primary">Create profile</button>
                    </div>
                ) : (
                    <button className="btn primary">Get started</button>
                )}
            </form>
        </main>
    );
}