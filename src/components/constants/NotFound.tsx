import { ArrowLeft, Compass, FileQuestion, SearchX } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "../../assets/Logo.png";

interface NotFoundProps {
  message?: string;
  title?: string;
  backTo?: string;
  backLabel?: string;
  fullScreen?: boolean;
}

const NotFound = ({
  message = "The page you are looking for doesn't exist or may have been moved.",
  title = "Page not found",
  backTo = "/",
  backLabel = "Back to dashboard",
  fullScreen = true,
}: NotFoundProps) => {
  return (
    <main
      className={`
        relative flex items-center justify-center overflow-hidden
        bg-[var(--background)] px-5 py-12 text-[var(--text-primary)]
        ${fullScreen ? "min-h-screen" : "min-h-[420px]"}
      `}
    >
      {/* Background ambient glows */}
      <div className="pointer-events-none absolute left-1/2 top-[-180px] h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.12),transparent_68%)] blur-3xl" />
      <div className="pointer-events-none absolute bottom-[-220px] right-[-150px] h-[400px] w-[400px] rounded-full bg-purple-500/[0.04] blur-[100px]" />

      <div className="relative z-10 w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center">
            <img
              src={Logo}
              alt="CashVault"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="text-lg font-bold tracking-tight">CashVault</span>
        </div>

        {/* Main Card */}
        <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_30px_100px_rgba(0,0,0,0.35)]">
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent" />

          <div className="px-6 py-9 text-center sm:px-9 sm:py-10">
            {/* Icon Badge */}
            <div className="relative mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)]">
              <Compass
                size={29}
                strokeWidth={1.6}
                className="text-[var(--accent)]"
              />
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--surface)] bg-[var(--surface-elevated)]">
                <SearchX size={13} className="text-[var(--accent)]" />
              </span>
            </div>

            {/* Status Pill */}
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--accent)]">
              <FileQuestion size={12} />
              Error 404
            </div>

            {/* Title & Description */}
            <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
              {title}
            </h1>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-[var(--text-muted)]">
              {message}
            </p>

            <div className="my-7 h-px bg-[var(--border-subtle)]" />

            {/* Action Button */}
            <Link
              to={backTo}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-bold text-white shadow-[0_8px_25px_rgba(139,92,246,0.15)] transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--accent-hover)]"
            >
              <ArrowLeft size={16} />
              {backLabel}
            </Link>
          </div>
        </section>

        {/* Footer Note */}
        <p className="mt-7 text-center text-[10px] text-[var(--text-disabled)]">
          CashVault Navigation &bull; Check the URL and try again.
        </p>
      </div>
    </main>
  );
};

export default NotFound;