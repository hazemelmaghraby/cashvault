
import { ArrowRight, Download, Globe, Monitor, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";
import {
  APK_DOWNLOAD_URL,
  WINDOWS_DOWNLOAD_URL,
} from "../platform/downloadUrls";

const PlatformsSection = () => {
  return (
    <section
      id="platforms"
      className="border-t border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div data-animate className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-[var(--accent)]">
            Wherever you are
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Your finances, across platforms.
          </h2>

          <p className="mt-4 text-sm leading-7 text-[var(--text-muted)]">
            Choose the experience that works best for you. Your
            financial management should fit into your life.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-3">
          {/* WEB APP */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7">
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)] to-transparent text-[var(--accent)] shadow-[0_8px_24px_rgba(139,92,246,0.12)]">
                <Globe size={23} strokeWidth={1.8} />
              </span>

              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10px] font-semibold text-[var(--accent)]">
                AVAILABLE
              </span>
            </div>

            <h3 className="mt-6 text-xl font-bold">
              Web application
            </h3>

            <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
              Access your personal finance dashboard directly from
              your desktop browser.
            </p>

            <Link
              to="/login"
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)] transition hover:gap-3"
            >
              Open CashVault <ArrowRight size={16} />
            </Link>
          </div>

          {/* WINDOWS APP */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7">
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)] to-transparent text-[var(--accent)] shadow-[0_8px_24px_rgba(139,92,246,0.12)]">
                <Monitor size={23} strokeWidth={1.8} />
              </span>

              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10px] font-semibold text-[var(--accent)]">
                AVAILABLE
              </span>
            </div>

            <h3 className="mt-6 text-xl font-bold">
              Windows application
            </h3>

            <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
              Download the Windows installer for a dedicated desktop
              app with auto-updates and native notifications.
            </p>

            <a
              href={WINDOWS_DOWNLOAD_URL}
              download
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)] transition hover:gap-3"
            >
              Download Setup.exe <Download size={15} />
            </a>
          </div>

          {/* ANDROID APP */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7">
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)] to-transparent text-[var(--accent)] shadow-[0_8px_24px_rgba(139,92,246,0.12)]">
                <Smartphone size={23} strokeWidth={1.8} />
              </span>

              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10px] font-semibold text-[var(--accent)]">
                AVAILABLE
              </span>
            </div>

            <h3 className="mt-6 text-xl font-bold">
              Android application
            </h3>

            <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
              Take CashVault with you. Download the Android APK
              and manage your money on the go.
            </p>

            <a
              href={APK_DOWNLOAD_URL}
              download
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)] transition hover:gap-3"
            >
              Download APK <Download size={15} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PlatformsSection;
