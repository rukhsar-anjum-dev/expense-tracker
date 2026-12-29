import { useProfile } from "../ProfileContext";

export default function SummaryCards({ income, expense, balanceLabel = "Current Balance" }) {
  const { money } = useProfile();
  const rate = income > 0 ? Math.round(((income - expense) / income) * 100) : null;

  const cards = [
    { label: "Total Income", value: income, cls: "income" },
    { label: "Total Expenses", value: expense, cls: "expense" },
    { label: balanceLabel, value: income - expense, cls: "balance" },
    { label: "Savings Rate", display: rate === null ? "—" : `${rate}%`, cls: "balance" },
  ];

  return (
    <section className="cards">
      {cards.map((c) => (
        <article key={c.label} className={`card stat ${c.cls}`}>
          <span>{c.label}</span>
          <strong>{c.display ?? money(c.value)}</strong>
        </article>
      ))}
    </section>
  );
}