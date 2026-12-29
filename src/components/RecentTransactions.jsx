import TransactionRow from "./TransactionRow";

export default function RecentTransactions({ transactions, onViewAll }) {
  const recent = [...transactions]
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  return (
    <section className="card">
      <div className="history-head">
        <h2>Recent Transactions</h2>
        {recent.length > 0 && (
          <button className="btn ghost" onClick={onViewAll}>View all</button>
        )}
      </div>
      <ul>
        {recent.length ? (
          recent.map((t) => <TransactionRow key={t.id} t={t} />)
        ) : (
          <li className="empty">No transactions yet.</li>
        )}
      </ul>
    </section>
  );
}