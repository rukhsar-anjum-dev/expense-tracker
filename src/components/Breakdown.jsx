import { colorOf } from "../utils";   
import { useProfile } from "../ProfileContext";

export default function Breakdown({ transactions }) {
  const { money } = useProfile(); 
  const byCat = Object.create(null);
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });

  const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0);

  const gradient = entries
  .map(([cat, v], i) => {
    const before = entries.slice(0, i).reduce((s, [, x]) => s + x, 0);
    const start = (before / total) * 100;
    const end = ((before + v) / total) * 100;
    return `${colorOf(cat)} ${start}% ${end}%`;
  })
  .join(", ");

  return (
    <section className="card">
      <h2>Spending by Category</h2>
      {total ? (
        <div className="donut-wrap">
          <div className="donut" style={{ background: `conic-gradient(${gradient})` }}>
            <div><small>Total spent</small><strong>{money(total)}</strong></div>
          </div>
          <ul className="cat-list">
            {entries.map(([cat, v]) => (
              <li key={cat}>
                <i style={{ background: colorOf(cat) }} />
                <span>{cat}</span>
                <small>{money(v)}</small>
                <b>{Math.round((v / total) * 100)}%</b>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="empty">No expenses yet.</p>
      )}
    </section>
  );
}