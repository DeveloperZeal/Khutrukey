import { useMemo, useState } from "react";
import PageHeader from "../components/ui/PageHeader";
import KpiCard from "../components/ui/KpiCard";
import ProductTile from "../components/ui/ProductTile";
import TransactionDetail from "../components/ui/TransactionDetail";
import Link from "../components/ui/Link";
import Icon from "../components/ui/Icon";
import { useData } from "../store/useData";
import { formatNPR, formatDate } from "../lib/format";
import { startOfDay } from "../lib/periods";
import { summarize, filterRange } from "../lib/analytics";

const RECENT_LIMIT = 5;

export default function Dashboard() {
  const { transactions } = useData();
  const [selected, setSelected] = useState(null);

  const { today, recent } = useMemo(() => {
    const start = startOfDay(0);
    const end = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + 1,
    );
    return {
      today: summarize(filterRange(transactions, start, end)),
      recent: transactions
        .slice()
        .sort((a, b) => +new Date(b.date) - +new Date(a.date))
        .slice(0, RECENT_LIMIT),
    };
  }, [transactions]);

  return (
    <div className="page">
      <PageHeader
        title="Dashboard"
        actions={
          <Link to="/transactions/new" className="btn btn--dark">
            <Icon name="plus" size={15} /> New transaction
          </Link>
        }
      />

      <div className="grid-2">
        <KpiCard
          label="Today's Revenue"
          icon="receipt"
          value={formatNPR(today.revenue, { decimals: 0 })}
        />
        <KpiCard
          label="Profit"
          icon="trendUp"
          value={formatNPR(today.pnl, { signed: true, decimals: 0 })}
        />
      </div>

      <section className="card dashboard-recent">
        <div className="card-row">
          <h3 className="card-title">Recent Transactions</h3>
          <Link to="/transactions" className="link-btn">
            View all <Icon name="arrowRight" size={14} />
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="table-empty">No transactions yet.</p>
        ) : (
          <ul className="recent">
            {recent.map((tx) => (
              <li key={tx.id}>
                <button
                  type="button"
                  className="recent__row"
                  onClick={() => setSelected(tx)}
                >
                  <ProductTile icon={tx.icon} />
                  <span className="recent__main">
                    <span className="cell-title">{tx.item}</span>
                    <span className="cell-sub">
                      {tx.type === "SELL" ? "Sale" : "Purchase"} ·{" "}
                      {formatDate(tx.date)}
                    </span>
                  </span>
                  <span className="recent__nums">
                    <span className="recent__total">
                      {formatNPR(tx.total, { decimals: 0 })}
                    </span>
                    <span
                      className={`recent__pnl ${tx.pnl > 0 ? "pnl--pos" : tx.pnl < 0 ? "pnl--neg" : "pnl--flat"}`}
                    >
                      {formatNPR(tx.pnl, { signed: true, decimals: 0 })}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selected && (
        <TransactionDetail tx={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
