import { ArrowRight, ShieldCheck, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "../../../../assets/Logo.png";

const AndroidLanding = () => {
  return (
    <main className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--text-primary)]">
      <header className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
        <img src={Logo} alt="CashVault" className="h-9 w-9 object-contain" />
        <span className="text-lg font-bold tracking-tight">CashVault</span>
      </header>

      <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-14">
        <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)]">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          CashVault for Android
        </div>

        <h1 className="text-4xl font-bold leading-tight tracking-tight">
          Your money.
          <br />
          <span className="text-[var(--accent)]">Under control.</span>
        </h1>

        <p className="mt-5 text-base leading-7 text-[var(--text-muted)]">
          Manage your wallets, track your transactions, and stay on top of your
          finances wherever you go.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-4 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
          >
            Sign in
            <ArrowRight size={17} />
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-4 text-sm font-semibold text-[var(--text-primary)]"
          >
            Create an account
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition duration-300 hover:-translate-y-1 hover:border-[var(--accent-border)]">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)] to-transparent text-[var(--accent)] shadow-[0_8px_24px_rgba(139,92,246,0.12)]">
              <Wallet size={20} strokeWidth={1.8} />
            </div>
            <h2 className="text-sm font-bold">Your wallets</h2>
            <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
              Keep your accounts organized.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition duration-300 hover:-translate-y-1 hover:border-[var(--accent-border)]">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)] to-transparent text-[var(--accent)] shadow-[0_8px_24px_rgba(139,92,246,0.12)]">
              <ShieldCheck size={20} strokeWidth={1.8} />
            </div>
            <h2 className="text-sm font-bold">Clear overview</h2>
            <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
              Understand your finances at a glance.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
};

export default AndroidLanding;