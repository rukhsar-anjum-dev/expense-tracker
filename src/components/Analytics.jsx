import { useState } from "react";
import SummaryCards from "./SummaryCards";
import Chart from "./Chart";
import Breakdown from "./Breakdown";
import Insights from "./Insights";
import { monthKey, monthName, total, comparePeriods } from "../utils";

export default function Analytics({ transactions }) {
  const thisYear = String(new Date().getFullYear());
  const [mode, setMode] = useState("month");
  const [month, setMonth] = useState(monthKey());
  const [year, setYear] = useState(thisYear);

  // Only months/years that have data, plus the current and selected ones
  const months = [...new Set([monthKey(), month, ...transactions.map((t) => t.date.slice(0, 7))])].sort().reverse();
  const years = [...new Set([thisYear, year, ...transactions.map((t) => t.date.slice(0, 4))])].sort().reverse();

  const isMonth = mode === "month";
  const periods = comparePeriods(transactions, isMonth ? month : year);
  const chartEnd = new Date(isMonth ? `${month}-01T00:00` : `${year}-12-01T00:00`);

  return (
    <>
      <div className="analytics-bar">
        <div className="seg" role="group" aria-label="Period type">
          {[["month", "Monthly"], ["year", "Yearly"]].map(([id, text]) => (
            <button key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>{text}</button>
          ))}
        </div>
        <select
          aria-label={isMonth ? "Choose month" : "Choose year"}
          value={isMonth ? month : year}
          onChange={(e) => (isMonth ? setMonth : setYear)(e.target.value)}
        >
          {isMonth
            ? months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)
            : years.map((y) => <option key={y}>{y}</option>)}
        </select>
      </div>

      <SummaryCards
        income={total(periods.current, "income")}
        expense={total(periods.current, "expense")}
        balanceLabel="Net Savings"
      />

      <section className="analytics">
        <Chart
          transactions={transactions}
          count={12}
          end={chartEnd}
          title={isMonth ? `Last 12 months to ${monthName(month)}` : `Income vs Expenses in ${year}`}
        />
        <Breakdown transactions={periods.current} />
      </section>

      <Insights {...periods} />
    </>
  );
}