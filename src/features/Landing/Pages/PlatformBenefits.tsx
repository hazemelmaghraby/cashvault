
import {
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  ChartNoAxesCombined,
  Monitor,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  WalletCards,
} from "lucide-react";

interface PlatformBenefitsProps {
  platform: "android" | "windows";
}

const PlatformBenefits = ({ platform }: PlatformBenefitsProps) => {
  const benefits =
    platform === "windows"
      ? [
          { icon: WalletCards, label: "All your wallets" },
          { icon: ArrowLeftRight, label: "Easy transfers" },
          { icon: ChartNoAxesCombined, label: "Financial reports" },
          { icon: RefreshCw, label: "Auto-updates" },
          { icon: Bell, label: "Native notifications" },
          { icon: Monitor, label: "Desktop experience" },
        ]
      : [
          { icon: WalletCards, label: "All your wallets" },
          { icon: ArrowLeftRight, label: "Easy transfers" },
          { icon: ChartNoAxesCombined, label: "Financial reports" },
          { icon: ArrowUpRight, label: "Track expenses" },
          { icon: ReceiptText, label: "Digital receipts" },
          { icon: ShieldCheck, label: "Personal account" },
        ];

  return (
    <div
      data-animate
      className="mx-auto mt-16 grid max-w-2xl grid-cols-2 gap-3 text-left sm:grid-cols-3"
    >
      {benefits.map(({ icon: Icon, label }) => (
        <div
          key={label}
          className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-border)]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)] to-transparent text-[var(--accent)]">
            <Icon size={17} strokeWidth={1.8} />
          </span>

          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
};

export default PlatformBenefits;
