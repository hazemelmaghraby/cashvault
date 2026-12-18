import { Link, Navigate } from "react-router-dom";
import { useLayoutEffect, useRef, useState } from "react";
import { animatePageIn } from "../utils/animations";
import Logo from "../assets/Logo.png";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";

type DevicePlatform = "android" | "ios" | "windows" | "desktop";

// Place both CashVault.apk and the Windows setup .exe inside the public/ folder.
const APK_DOWNLOAD_URL = "/https://github.com/hazemelmaghraby/cashvault/releases/latest/download/CashVault.apk";
const WINDOWS_DOWNLOAD_URL =
  "https://github.com/hazemelmaghraby/cashvault/releases/latest/download/CashVault.Setup.0.6.0.exe";

const detectPlatform = (): DevicePlatform => {
  if (typeof navigator === "undefined") return "desktop";

  const ua = navigator.userAgent;

  if (/android/i.test(ua)) return "android";

  // iPadOS may identify itself as Macintosh.
  if (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  ) {
    return "ios";
  }

  if (/Win/i.test(ua) || /Windows/i.test(navigator.platform)) {
    return "windows";
  }

  return "desktop";
};

const features = [
  {
    number: "01",
    title: "Multiple Wallets",
    description:
      "Manage your bank accounts, digital wallets, and physical cash from one place.",
    icon: "◈",
  },
  {
    number: "02",
    title: "Smart Transactions",
    description:
      "Track income, expenses, and transactions with detailed categories.",
    icon: "↗",
  },
  {
    number: "03",
    title: "Instant Transfers",
    description:
      "Move money between your wallets while keeping your balances accurate.",
    icon: "⇄",
  },
  {
    number: "04",
    title: "Financial Insights",
    description:
      "Understand your spending habits through organized financial reports.",
    icon: "▥",
  },
  {
    number: "05",
    title: "Digital Receipts",
    description:
      "Keep your financial records organized and generate transaction receipts.",
    icon: "▤",
  },
  {
    number: "06",
    title: "Your Private Space",
    description:
      "Access your personal financial information through your own account.",
    icon: "◇",
  },
];

const LogoMark = ({ size = "normal" }: { size?: "normal" | "small" }) => (
  <div
    className={`flex shrink-0 items-center justify-center ${
      size === "normal" ? "h-9 w-9" : "h-7 w-7"
    }`}
  >
    <img
      src={Logo}
      alt="CashVault logo"
      className="h-full w-full object-contain"
    />
  </div>
);

const LandingPage = () => {
  const pageRef = useRef<HTMLDivElement>(null);
  const [platform] = useState<DevicePlatform>(detectPlatform);

  const { user, loading } = useAuth();

  useLayoutEffect(() => {
    if (!pageRef.current || loading || user) return;

    animatePageIn(pageRef.current);
  }, [loading, user]);

  // Wait until Firebase finishes checking authentication.
  if (loading) return <Loading />;

  // Authenticated users should never see the landing page.
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const isAndroid = platform === "android";
  const isWindows = platform === "windows";
  const isMobile = platform === "android" || platform === "ios";

  return (
    <div
      ref={pageRef}
      className="min-h-screen overflow-hidden bg-[var(--background)] text-[var(--text-primary)]"
    >
      {/* NAVIGATION */}
      <header className="relative z-20 border-b border-[var(--border-subtle)]">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <LogoMark />

            <span className="text-base font-bold tracking-tight">
              CashVault
            </span>
          </Link>

          {!isMobile && (
            <>
              <nav className="flex items-center gap-8">
                <a
                  href="#features"
                  className="text-sm text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                >
                  Features
                </a>

                <a
                  href="#about"
                  className="text-sm text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                >
                  About
                </a>

                <a
                  href="#platforms"
                  className="text-sm text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                >
                  Platforms
                </a>
              </nav>

              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                >
                  Sign in
                </Link>

                <Link
                  to="/register"
                  className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                >
                  Get started
                </Link>
              </div>
            </>
          )}

          {isMobile && (
            <Link
              to="/login"
              className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium transition hover:border-[var(--accent-border)]"
            >
              Sign in
            </Link>
          )}
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="relative">
          <div className="pointer-events-none absolute left-1/2 top-[-180px] h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.15),transparent_68%)] blur-3xl" />

          <div
            className={`relative mx-auto max-w-7xl px-5 text-center sm:px-8 ${
              isMobile
                ? "pb-20 pt-20 sm:pt-28"
                : "pb-20 pt-28 sm:pt-32"
            }`}
          >
            <div data-animate className="mx-auto max-w-3xl">
              {/* STATUS */}
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />

                {isAndroid
                  ? "CashVault for Android"
                  : isWindows
                    ? "CashVault for Windows"
                    : platform === "ios"
                      ? "CashVault Mobile Experience"
                      : "Your personal finance companion"}
              </div>

              {/* ANDROID HERO */}
              {isAndroid ? (
                <>
                  <h1 className="text-4xl font-bold leading-[1.12] tracking-[-0.045em] sm:text-6xl">
                    Your finances.
                    <br />
                    <span className="text-[var(--accent)]">
                      Right in your pocket.
                    </span>
                  </h1>

                  <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-[var(--text-muted)] sm:text-lg">
                    Meet CashVault for Android. Keep your wallets,
                    transactions, transfers, and financial insights
                    accessible wherever life takes you.
                  </p>

                  <div className="mt-9 flex flex-col items-center gap-4">
                    <a
                      href={APK_DOWNLOAD_URL}
                      download
                      className="flex w-full max-w-sm items-center justify-center gap-3 rounded-xl bg-[var(--accent)] px-7 py-4 text-base font-bold text-white shadow-[0_12px_40px_rgba(139,92,246,0.2)] transition duration-200 hover:-translate-y-1 hover:bg-[var(--accent-hover)]"
                    >
                      <span className="text-xl">↓</span>
                      Download for Android
                    </a>

                    <p className="text-xs text-[var(--text-disabled)]">
                      Android APK · Install manually on your device
                    </p>

                    <Link
                      to="/login"
                      className="mt-2 text-sm text-[var(--text-muted)] underline decoration-[var(--border)] underline-offset-4 transition hover:text-[var(--text-primary)]"
                    >
                      Prefer using the web version?
                    </Link>
                  </div>
                </>
              ) : isWindows ? (
                <>
                  <h1 className="text-5xl font-bold leading-[1.08] tracking-[-0.05em] sm:text-7xl">
                    Your finances.
                    <br />
                    <span className="text-[var(--accent)]">
                      Built for your desktop.
                    </span>
                  </h1>

                  <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-[var(--text-muted)] sm:text-lg">
                    Meet CashVault for Windows. A dedicated desktop
                    experience with native notifications, automatic
                    updates, and fast access to all your wallets and reports.
                  </p>

                  <div className="mt-9 flex flex-col items-center gap-4">
                    <a
                      href={WINDOWS_DOWNLOAD_URL}
                      download
                      className="flex w-full max-w-sm items-center justify-center gap-3 rounded-xl bg-[var(--accent)] px-7 py-4 text-base font-bold text-white shadow-[0_12px_40px_rgba(139,92,246,0.2)] transition duration-200 hover:-translate-y-1 hover:bg-[var(--accent-hover)]"
                    >
                      <span className="text-xl">↓</span>
                      Download for Windows
                    </a>

                    <p className="text-xs text-[var(--text-disabled)]">
                      Windows x64 Installer · v0.6.0 · Auto-updates enabled
                    </p>

                    <Link
                      to="/login"
                      className="mt-2 text-sm text-[var(--text-muted)] underline decoration-[var(--border)] underline-offset-4 transition hover:text-[var(--text-primary)]"
                    >
                      Prefer using the web version?
                    </Link>
                  </div>
                </>
              ) : platform === "ios" ? (
                <>
                  <h1 className="text-4xl font-bold leading-[1.12] tracking-[-0.045em] sm:text-6xl">
                    Your money.
                    <br />
                    <span className="text-[var(--accent)]">
                      Under control.
                    </span>
                  </h1>

                  <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-[var(--text-muted)] sm:text-lg">
                    CashVault brings your finances together in one
                    organized space. Access your account directly
                    through the web experience on your device.
                  </p>

                  <div className="mt-9 flex flex-col items-center gap-4">
                    <Link
                      to="/login"
                      className="w-full max-w-sm rounded-xl bg-[var(--accent)] px-7 py-4 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
                    >
                      Open CashVault Web
                    </Link>

                    <p className="text-xs text-[var(--text-disabled)]">
                      The Android APK is not compatible with iOS.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <h1 className="text-5xl font-bold leading-[1.08] tracking-[-0.05em] sm:text-7xl">
                    Your money.
                    <br />
                    <span className="text-[var(--accent)]">
                      Under control.
                    </span>
                  </h1>

                  <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-[var(--text-muted)] sm:text-lg">
                    A smarter way to manage your personal finances.
                    Track your wallets, monitor your spending, manage
                    transfers, and understand where your money goes.
                    All in one place.
                  </p>

                  <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                    <Link
                      to="/register"
                      className="rounded-xl bg-[var(--accent)] px-7 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[var(--accent-hover)]"
                    >
                      Get started
                      <span className="ml-2">→</span>
                    </Link>

                    <a
                      href="#features"
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-7 py-3.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
                    >
                      Explore features
                    </a>
                  </div>

                  <p className="mt-5 text-xs text-[var(--text-disabled)]">
                    Also available for Windows and Android.
                  </p>
                </>
              )}
            </div>

            {/* DESKTOP DASHBOARD PREVIEW */}
            {!isMobile && (
              <div
                data-animate
                className="relative mx-auto mt-20 max-w-5xl"
              >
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
                      {[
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
                      ].map((item) => (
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
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
                        <h3 className="text-sm font-semibold">
                          Income vs Expenses
                        </h3>

                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          Financial activity over the last 6 months
                        </p>

                        <div className="mt-7 flex h-36 items-end justify-between gap-2">
                          {[
                            42, 68, 48, 82, 61, 92,
                            70, 84, 56, 76, 64, 88,
                          ].map((height, index) => (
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

                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
                        <h3 className="text-sm font-semibold">
                          Recent Transactions
                        </h3>

                        <div className="mt-5 space-y-5">
                          {[
                            ["Salary", "+EGP 15,000", true],
                            ["Groceries", "-EGP 850", false],
                            ["Netflix", "-EGP 300", false],
                          ].map(([name, amount, income]) => (
                            <div
                              key={name as string}
                              className="flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                                    income
                                      ? "bg-[var(--income-soft)] text-[var(--income)]"
                                      : "bg-[var(--expense-soft)] text-[var(--expense)]"
                                  }`}
                                >
                                  {income ? "↓" : "↑"}
                                </div>

                                <div>
                                  <p className="text-xs font-semibold">
                                    {name}
                                  </p>

                                  <p className="mt-1 text-[10px] text-[var(--text-disabled)]">
                                    Today
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`text-xs font-bold ${
                                  income
                                    ? "text-[var(--income)]"
                                    : "text-[var(--expense)]"
                                }`}
                              >
                                {amount}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <p className="mt-5 text-center text-[10px] text-[var(--text-disabled)]">
                      Illustrative dashboard preview
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ANDROID & WINDOWS APP BENEFITS */}
            {(isAndroid || isWindows) && (
              <div
                data-animate
                className="mx-auto mt-16 grid max-w-2xl grid-cols-2 gap-3 text-left sm:grid-cols-3"
              >
                {(isWindows
                  ? [
                      ["◈", "All your wallets"],
                      ["⇄", "Easy transfers"],
                      ["▥", "Financial reports"],
                      ["↻", "Auto-updates"],
                      ["▤", "Native notifications"],
                      ["◇", "Desktop experience"],
                    ]
                  : [
                      ["◈", "All your wallets"],
                      ["⇄", "Easy transfers"],
                      ["▥", "Financial reports"],
                      ["↗", "Track expenses"],
                      ["▤", "Digital receipts"],
                      ["◇", "Personal account"],
                    ]
                ).map(([icon, label]) => (
                  <div
                    key={label}
                    className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
                  >
                    <span className="text-lg text-[var(--accent)]">
                      {icon}
                    </span>

                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* FEATURES */}
        <section
          id="features"
          className="border-t border-[var(--border-subtle)]"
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

                    <span className="text-xl text-[var(--text-disabled)] transition group-hover:text-[var(--accent)]">
                      {feature.icon}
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

        {/* PLATFORMS */}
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
                  <span className="text-3xl">▣</span>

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
                  Open CashVault <span>→</span>
                </Link>
              </div>

              {/* WINDOWS APP */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7">
                <div className="flex items-center justify-between">
                  <span className="text-3xl">⊞</span>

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
                  Download Setup.exe <span>↓</span>
                </a>
              </div>

              {/* ANDROID APP */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7">
                <div className="flex items-center justify-between">
                  <span className="text-3xl">▯</span>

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
                  Download APK <span>↓</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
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

                {isAndroid ? (
                  <a
                    href={APK_DOWNLOAD_URL}
                    download
                    className="mt-8 inline-flex rounded-xl bg-[var(--accent)] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
                  >
                    Download CashVault for Android ↓
                  </a>
                ) : isWindows ? (
                  <a
                    href={WINDOWS_DOWNLOAD_URL}
                    download
                    className="mt-8 inline-flex rounded-xl bg-[var(--accent)] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
                  >
                    Download CashVault for Windows ↓
                  </a>
                ) : (
                  <Link
                    to="/register"
                    className="mt-8 inline-flex rounded-xl bg-[var(--accent)] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
                  >
                    Create your account
                    <span className="ml-2">→</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <LogoMark size="small" />

            <span className="text-sm font-bold">
              CashVault
            </span>
          </div>

          <p className="text-xs text-[var(--text-disabled)]">
            © {new Date().getFullYear()} CashVault. All rights reserved.
          </p>

          <p className="text-xs text-[var(--text-disabled)]">
            Personal finance, made simpler.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;