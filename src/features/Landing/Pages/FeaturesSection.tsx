
import {
  ArrowLeftRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  ReceiptText,
  ShieldCheck,
  WalletCards,
} from "lucide-react";

const features = [
  {
    number: "01",
    title: "Multiple Wallets",
    description:
      "Manage your bank accounts, digital wallets, and physical cash from one place.",
    icon: WalletCards,
  },
  {
    number: "02",
    title: "Smart Transactions",
    description:
      "Track income, expenses, and transactions with detailed categories.",
    icon: ArrowUpRight,
  },
  {
    number: "03",
    title: "Instant Transfers",
    description:
      "Move money between your wallets while keeping your balances accurate.",
    icon: ArrowLeftRight,
  },
  {
    number: "04",
    title: "Financial Insights",
    description:
      "Understand your spending habits through organized financial reports.",
    icon: ChartNoAxesCombined,
  },
  {
    number: "05",
    title: "Digital Receipts",
    description:
      "Keep your financial records organized and generate transaction receipts.",
    icon: ReceiptText,
  },
  {
    number: "06",
    title: "Your Private Space",
    description:
      "Access your personal financial information through your own account.",
    icon: ShieldCheck,
  },
];

const FeaturesSection = () => {
  return (
    <section
      id="features"
      className="border-t border-[var(--border-subtle)] mt-19"
    >
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
        <div data-animate className="max-w-2xl">
          <p className="text-sm font-semibold text-[var(--accent)]">
            Everything in one place
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Financial management, without the complexity.
          </h2>

          <p className="mt-4 text-sm leading-7 text-[var(--text-muted)] sm:text-base">
            From everyday spending to managing multiple wallets,
            CashVault helps you build a clearer picture of your money.
          </p>
        </div>

        <div
          data-animate
          className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {features.map((feature) => (
            <article
              key={feature.number}
              className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 transition duration-300 hover:-translate-y-1 hover:border-[var(--accent-border)] hover:bg-[var(--surface-hover)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--accent)]">
                  {feature.number}
                </span>

                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)] to-transparent text-[var(--accent)] shadow-[0_8px_24px_rgba(139,92,246,0.12)] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_12px_30px_rgba(139,92,246,0.2)]">
                  <feature.icon size={20} strokeWidth={1.8} />
                </span>
              </div>

              <h3 className="mt-8 text-base font-bold">
                {feature.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-[var(--text-muted)]">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
