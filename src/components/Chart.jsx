import { useProfile } from "../ProfileContext";

export default function Chart({ transactions, count = 6, end = new Date(), title = "Income vs Expenses" }) {
  const { money } = useProfile();

  // `count` months ending at the month of `end`
  const months = Array.from({ length: count }, (_, i) => {
    const d = new Date(end.getFullYear(), end.getMonth() - (count - 1) + i, 1);
    return {
      key: d.toLocaleDateString("en-CA").slice(0, 7),
      label: d.toLocaleDateString("en-IN", { month: "short" }),
      full: d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      income: 0,
      expense: 0,
    };
  });

  transactions.forEach((t) => {
    const m = months.find((x) => x.key === t.date.slice(0, 7));
    if (m) m[t.type] += t.amount;
  });

  const max = Math.max(...months.flatMap((m) => [m.income, m.expense]), 1);

  return (
    <section className="card chart-card">
      <div className="chart-head">
        <h2>{title}</h2>
        <div className="legend">
          <span className="income">Income</span>
          <span className="expense">Expense</span>
        </div>
      </div>
      <div className="chart" role="img" aria-label={`${title}, month by month`}>
        {months.map((m) => (
          <div className="month" key={m.key}>
            <div className="bars">
              <i className="income" style={{ height: `${(m.income / max) * 100}%` }}
                 title={`${m.full} income: ${money(m.income)}`} />
              <i className="expense" style={{ height: `${(m.expense / max) * 100}%` }}
                 title={`${m.full} expenses: ${money(m.expense)}`} />
            </div>
            <small>{m.label}</small>
          </div>
        ))}
      </div>
    </section>
  );
}