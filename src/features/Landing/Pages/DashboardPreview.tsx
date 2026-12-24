
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

const financialCards = [
  {
    label: "Total Balance",
    value: "EGP 42,850",
    detail: "Across all wallets",
  },
  {
    label: "Total Income",
    value: "EGP 18,400",
    detail: "Total money received",
  },
  {
    label: "Total Expenses",
    value: "EGP 7,250",
    detail: "Total money spent",
  },
];

const chartData = [42, 68, 48, 82, 61, 92, 70, 84, 56, 76, 64, 88];

const recentTransactions = [
  { name: "Salary", amount: "+EGP 15,000", type: "income" },
  { name: "Groceries", amount: "-EGP 850", type: "expense" },
  { name: "Netflix", amount: "-EGP 300", type: "expense" },
] as const;

const DashboardPreview = () => {
  return (
    <div
      data-animate
      className="relative mx-auto mt-20 max-w-5xl"
    >
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-10 rounded-full bg-[var(--accent)] opacity-[0.08] blur-[100px]" />

      <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_30px_100px_rgba(0,0,0,0.4)]">

        {/* WINDOW HEADER */}
        <div className="flex h-11 items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-elevated)] px-5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/60" />
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/60" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-400/60" />

          <span className="ml-4 text-[10px] text-[var(--text-disabled)]">
            CashVault / Dashboard
          </span>
        </div>

        {/* PREVIEW CONTENT */}
        <div className="p-6 text-left sm:p-9">

          {/* HEADING */}
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Financial overview
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              Your dashboard
            </h2>

            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Everything you need to stay on top of your money.
            </p>
          </div>

          {/* FINANCIAL CARDS */}
          <div className="grid gap-4 sm:grid-cols-3">
            {financialCards.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5"
              >
                <p className="text-xs text-[var(--text-muted)]">
                  {item.label}
                </p>

                <p className="mt-3 text-xl font-bold tracking-tight">
                  {item.value}
                </p>

                <p className="mt-2 text-xs text-[var(--text-disabled)]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          {/* CHART + RECENT TRANSACTIONS */}
          <div className="mt-5 grid gap-4 lg:grid-cols-[1.5fr_1fr]">

            {/* CHART */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
              <h3 className="text-sm font-semibold">
                Income vs Expenses
              </h3>

              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Financial activity over the last 6 months
              </p>

              <div className="mt-7 flex h-36 items-end justify-between gap-2">
                {chartData.map((height, index) => (
                  <div
                    key={index}
                    className="flex h-full flex-1 items-end gap-1"
                  >
                    <div
                      className="w-full rounded-t-sm bg-[var(--accent)] opacity-80"
                      style={{ height: `${height}%` }}
                    />

                    <div
                      className="w-full rounded-t-sm bg-[var(--expense)] opacity-40"
                      style={{
                        height: `${Math.max(height - 25, 20)}%`,
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* RECENT TRANSACTIONS */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
              <h3 className="text-sm font-semibold">
                Recent Transactions
              </h3>

              <div className="mt-5 space-y-5">
                {recentTransactions.map((transaction) => {
                  const isIncome = transaction.type === "income";

                  return (
                    <div
                      key={transaction.name}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                            isIncome
                              ? "bg-[var(--income-soft)] text-[var(--income)]"
                              : "bg-[var(--expense-soft)] text-[var(--expense)]"
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft size={16} />
                          ) : (
                            <ArrowUpRight size={16} />
                          )}
                        </div>

                        <div>
                          <p className="text-xs font-semibold">
                            {transaction.name}
                          </p>

                          <p className="mt-1 text-[10px] text-[var(--text-disabled)]">
                            Today
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-xs font-bold ${
                          isIncome
                            ? "text-[var(--income)]"
                            : "text-[var(--expense)]"
                        }`}
                      >
                        {transaction.amount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* DISCLAIMER */}
          <p className="mt-5 text-center text-[10px] text-[var(--text-disabled)]">
            Illustrative dashboard preview
          </p>
        </div>
      </div>
    </div>
  );
};

export default DashboardPreview;
