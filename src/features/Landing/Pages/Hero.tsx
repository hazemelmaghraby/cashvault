
import { ArrowRight, Download } from "lucide-react";
import { Link } from "react-router-dom";
import type { WebDevice, WebPlatform } from "../platform/platformTypes";
import {
  APK_DOWNLOAD_URL,
  WINDOWS_DOWNLOAD_URL,
} from "../platform/downloadUrls";

interface HeroProps {
  device: WebDevice | null;
  platform: WebPlatform | null;
}

const platformMessages: Partial<
  Record<
    WebPlatform,
    { label: string; title: string; description: string }
  >
> = {
  android: {
    label: "CashVault for Android",
    title: "Right in your pocket.",
    description:
      "Manage your wallets, transactions, transfers, and financial insights wherever life takes you.",
  },
  ios: {
    label: "CashVault Mobile Experience",
    title: "Under control.",
    description:
      "Access your CashVault account and manage your finances from your iPhone or iPad.",
  },
  windows: {
    label: "CashVault for Windows",
    title: "Built for your desktop.",
    description:
      "Manage your wallets, track your transactions, and stay on top of your finances from your Windows device.",
  },
};

const Hero = ({ device, platform }: HeroProps) => {
  const isMobile = device === "mobile";
  const platformMessage = platform ? platformMessages[platform] : undefined;
  const isPlatformSpecific = platformMessage !== undefined;
  const downloadUrl =
    platform === "android"
      ? APK_DOWNLOAD_URL
      : platform === "windows"
        ? WINDOWS_DOWNLOAD_URL
        : null;
  const downloadLabel =
    platform === "android"
      ? "Download for Android"
      : platform === "windows"
        ? "Download for Windows"
        : null;

  return (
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
            {platformMessage?.label ?? "Your personal finance companion"}
          </div>

          {/* HEADING */}
          <h1
            className={`font-bold tracking-[-0.045em] ${
              isMobile
                ? "text-4xl leading-[1.12] sm:text-6xl"
                : "text-5xl leading-[1.08] sm:text-7xl"
            }`}
          >
            Your money.
            <br />
            <span className="text-[var(--accent)]">
              {platformMessage?.title ?? "Under control."}
            </span>
          </h1>

          {/* DESCRIPTION */}
          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-[var(--text-muted)] sm:text-lg">
            {platformMessage?.description ??
              "A smarter way to manage your personal finances. Track your wallets, monitor your spending, manage transfers, and understand where your money goes. All in one place."}
          </p>

          {/* ACTIONS */}
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            {downloadUrl && downloadLabel ? (
              <>
                <a
                  href={downloadUrl}
                  download
                  className="rounded-xl bg-[var(--accent)] px-7 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[var(--accent-hover)]"
                >
                  {downloadLabel}
                  <Download className="ml-2 inline" size={16} />
                </a>

                <Link
                  to="/login"
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-7 py-3.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
                >
                  Use the web version
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/register"
                  className="rounded-xl bg-[var(--accent)] px-7 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[var(--accent-hover)]"
                >
                  Get started
                  <ArrowRight className="ml-2 inline" size={16} />
                </Link>

                <a
                  href="#features"
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-7 py-3.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
                >
                  Explore features
                </a>
              </>
            )}
          </div>

          <p className="mt-5 text-xs text-[var(--text-disabled)]">
            {downloadLabel
              ? platform === "android"
                ? "Android APK · Install manually on your device"
                : "Windows x64 installer · Auto-updates enabled"
              : isPlatformSpecific
                ? "Access CashVault securely through the web."
              : "Also available for Windows and Android."}
          </p>
        </div>
      </div>
    </section>
  );
};

export default Hero;
