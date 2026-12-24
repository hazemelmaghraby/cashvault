
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const FinalCTA = () => {
  return (
    <section
      id="about"
      className="border-t border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
        <div
          data-animate
          className="relative overflow-hidden rounded-3xl border border-[var(--accent-border)] bg-[var(--surface)] px-6 py-16 text-center sm:px-12"
        >
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)] opacity-[0.08] blur-[100px]" />

          <div className="relative">
            <p className="text-sm font-semibold text-[var(--accent)]">
              Take the first step
            </p>

            <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              Make every pound count.
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[var(--text-muted)]">
              Build better financial habits with a clearer,
              simpler way to manage your money.
            </p>

            <Link
              to="/register"
              className="mt-8 inline-flex rounded-xl bg-[var(--accent)] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
            >
              Create your account
              <ArrowRight className="ml-2 inline" size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FinalCTA;
