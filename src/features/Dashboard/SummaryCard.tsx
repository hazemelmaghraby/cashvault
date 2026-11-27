import { ArrowDownLeft, ArrowUpRight, WalletCards } from "lucide-react";

interface SummaryCardProps {
    title: string;
    amount: number;
    description: string;
    currency: string;
    type?: "balance" | "income" | "expense";
}

const SummaryCard = ({
    title,
    amount,
    description,
    type = "balance",
    currency,
}: SummaryCardProps) => {
    const styles = {
        balance: {
            icon: WalletCards,
            iconClass: "bg-[var(--accent-soft)] text-[var(--accent)]",
            valueClass: "text-[var(--text-primary)]",
            accentClass: "from-[var(--accent)]/20",
            sign: "",
        },
        income: {
            icon: ArrowDownLeft,
            iconClass: "bg-[var(--income-soft)] text-[var(--income)]",
            valueClass: "text-[var(--income)]",
            accentClass: "from-[var(--income)]/15",
            sign: "+",
        },
        expense: {
            icon: ArrowUpRight,
            iconClass: "bg-[var(--expense-soft)] text-[var(--expense)]",
            valueClass: "text-[var(--expense)]",
            accentClass: "from-[var(--expense)]/15",
            sign: "−",
        },
    }[type];
    const Icon = styles.icon;

    return (
        <div
            className="
                relative
                isolate
                overflow-hidden
                rounded-2xl
                border border-[var(--border)]
                bg-gradient-to-br
                from-[var(--surface-elevated)]
                via-[var(--surface)]
                to-[var(--surface)]
                p-5
                shadow-sm
                shadow-black/10
                transition
                duration-200
                hover:-translate-y-1
                hover:border-[var(--border-hover)]
                hover:shadow-lg
                hover:shadow-black/20
                sm:p-6
            "
        >
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -right-10 -top-14 z-0 h-40 w-40 rounded-full bg-gradient-to-br ${styles.accentClass} to-transparent blur-2xl`}
            />

            <div className="relative z-10">
                <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[var(--text-muted)]">
                        {title}
                    </p>
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${styles.iconClass}`}>
                        <Icon aria-hidden="true" size={19} strokeWidth={2} />
                    </span>
                </div>

                <p className={`mt-2 break-words text-2xl font-bold tracking-tight sm:text-3xl ${styles.valueClass}`}>
                    <span className="mr-1.5 text-base font-semibold text-[var(--text-muted)] sm:text-lg">{currency}</span>
                    {styles.sign}{Math.abs(amount).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                    })}
                </p>

                <p className="mt-2 text-xs font-medium text-[var(--text-muted)]">
                    {description}
                </p>
            </div>
        </div>
    );
};

export default SummaryCard;
