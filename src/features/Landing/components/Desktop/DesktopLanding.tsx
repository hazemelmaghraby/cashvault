
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Wallet,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Monitor,
} from "lucide-react";
import Logo from "../../../../assets/Logo.png";

const ElectronWelcome = () => {
  const features = [
    {
      icon: Wallet,
      title: "Manage your wallets",
      description: "Keep all your accounts organized in one place.",
    },
    {
      icon: ArrowLeftRight,
      title: "Track every transaction",
      description: "Monitor income, expenses, and transfers with ease.",
    },
    {
      icon: ChartNoAxesCombined,
      title: "Understand your money",
      description: "Get a clearer picture of your financial activity.",
    },
    {
      icon: ShieldCheck,
      title: "Your finances, organized",
      description: "A dedicated space for managing your personal finances.",
    },
  ];

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--background)] text-[var(--text-primary)]">
      {/* Background effects */}
      <div className="pointer-events-none absolute left-1/2 top-[-300px] h-[650px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.14),transparent_68%)] blur-3xl" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between border-b border-[var(--border)] px-8 py-5">
        <Link to="/" className="flex items-center gap-3">
          <img
            src={Logo}
            alt="CashVault"
            className="h-9 w-9 object-contain"
          />
          <span className="text-lg font-bold tracking-tight">CashVault</span>
        </Link>

        <div className="flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5">
          <Monitor size={14} className="text-[var(--accent)]" />
          <span className="text-xs font-semibold text-[var(--accent)]">
            Windows Desktop
          </span>
        </div>
      </header>

      {/* Main content */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16">
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            Your personal finance companion
          </div>

          <h1 className="text-5xl font-bold leading-[1.1] tracking-[-0.045em] sm:text-7xl">
            Your money.
            <br />
            <span className="text-[var(--accent)]">Under control.</span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-base leading-8 text-[var(--text-muted)] sm:text-lg">
            Welcome to CashVault for Windows. Manage your wallets, track your
            transactions, and stay on top of your finances — all from your
            desktop.
          </p>

          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-8 py-4 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[var(--accent-hover)]"
            >
              Sign in
              <ArrowRight size={17} />
            </Link>

            <Link
              to="/register"
              className="inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-8 py-4 text-sm font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-border)]"
            >
              Create an account
            </Link>
          </div>

          <p className="mt-5 text-xs text-[var(--text-disabled)]">
            Your finances, all in one place.
          </p>
        </section>

        {/* Feature cards */}
        <section className="mt-20 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 transition duration-300 hover:-translate-y-1 hover:border-[var(--accent-border)] hover:bg-[var(--surface-hover)]"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)] to-transparent text-[var(--accent)] shadow-[0_8px_24px_rgba(139,92,246,0.12)] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_12px_30px_rgba(139,92,246,0.2)]">
                  <Icon size={22} strokeWidth={1.8} />
                </div>

                <h2 className="text-sm font-bold">{feature.title}</h2>

                <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </section>
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[var(--border)] px-6 py-5 text-center">
        <p className="text-xs text-[var(--text-disabled)]">
          CashVault · Personal Finance Management
        </p>
      </footer>
    </main>
  );
};

export default ElectronWelcome;
