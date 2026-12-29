import { Lightbulb } from "lucide-react";
import { total } from "../utils";
import { useProfile } from "../ProfileContext";

export default function Insights({ current, previous, comparable, label, previousLabel }) {
  const { money } = useProfile();
  const income = total(current, "income");
  const expense = total(current, "expense");
  const lastExpense = total(previous, "expense");

  const insights = [];

  const byCat = Object.create(null);
  current
    .filter((t) => t.type === "expense")
    .forEach((t) => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  if (top) {
    insights.push(
      `${top[0]} is your biggest expense ${label}: ${money(top[1])}, or ${Math.round((top[1] / expense) * 100)}% of your spending.`
    );
  }

  if (comparable && expense > 0 && lastExpense > 0) {
    const change = Math.round(((expense - lastExpense) / lastExpense) * 100);
    insights.push(
      change === 0
        ? `Your spending is the same as ${previousLabel}.`
        : `You spent ${Math.abs(change)}% ${change > 0 ? "more" : "less"} than ${previousLabel}.`
    );
  }

  if (income > 0) {
    const rate = Math.round(((income - expense) / income) * 100);
    insights.push(
      rate >= 0
        ? `You saved ${rate}% of your income ${label}.`
        : `You spent ${money(expense - income)} more than you earned ${label}.`
    );
  }

  return (
    <section className="card">
      <h2>Insights</h2>
      {insights.length ? (
        <ul className="insights">
          {insights.map((text) => (
            <li key={text}>
              <Lightbulb size={18} aria-hidden="true" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">Add some income and expenses to see insights.</p>
      )}
    </section>
  );
}