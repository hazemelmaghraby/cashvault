
import { LockKeyhole } from "lucide-react";

interface LoadingProps {
    fullScreen?: boolean;
    text?: string;
}

const Loading = ({
    fullScreen = true,
    text = "Preparing your financial workspace...",
}: LoadingProps) => {
    return (
        <div
            className={`
                relative flex items-center justify-center
                overflow-hidden
                bg-[var(--background)]
                ${fullScreen ? "min-h-screen w-full" : "py-20"}
            `}
        >
            {/* Ambient background glow */}
            {fullScreen && (
                <>
                    <div className="
                        pointer-events-none absolute
                        left-1/2 top-1/2
                        h-72 w-72
                        -translate-x-1/2 -translate-y-1/2
                        rounded-full
                        bg-[var(--accent)]
                        opacity-[0.045]
                        blur-[100px]
                    " />

                    <div className="
                        pointer-events-none absolute
                        inset-0
                        bg-[radial-gradient(ellipse_at_center,transparent_20%,var(--background)_85%)]
                    " />
                </>
            )}

            <div className="relative z-10 flex flex-col items-center">

                {/* Animated emblem */}
                <div className="relative flex h-24 w-24 items-center justify-center">

                    {/* Outer orbit */}
                    <div
                        className="
                            absolute inset-0
                            rounded-full
                            border border-[var(--border)]
                            border-t-[var(--accent)]
                            animate-spin
                        "
                        style={{ animationDuration: "3s" }}
                    />

                    {/* Second orbit */}
                    <div
                        className="
                            absolute inset-2
                            rounded-full
                            border border-dashed
                            border-[var(--accent)]
                            opacity-30
                            animate-spin
                        "
                        style={{
                            animationDuration: "8s",
                            animationDirection: "reverse",
                        }}
                    />

                    {/* Ambient glow */}
                    <div className="
                        absolute inset-5
                        rounded-full
                        bg-[var(--accent)]
                        opacity-10
                        blur-xl
                        animate-pulse
                    " />

                    {/* Center emblem */}
                    <div className="
                        relative flex h-12 w-12
                        items-center justify-center
                        rounded-2xl
                        border border-[var(--accent-border)]
                        bg-[var(--surface-elevated)]
                        shadow-[0_0_30px_rgba(139,92,246,0.12)]
                    ">
                        <LockKeyhole
                            className="
                                h-5 w-5
                                text-[var(--accent)]
                            "
                            strokeWidth={1.8}
                        />
                    </div>

                    {/* Orbiting indicator */}
                    <span className="
                        absolute right-2 top-2
                        h-2 w-2
                        rounded-full
                        bg-[var(--accent)]
                        shadow-[0_0_10px_var(--accent)]
                    " />

                </div>

                {/* Brand identity */}
                <div className="mt-8 text-center">

                    <h2 className="
                        text-sm font-bold
                        tracking-[0.28em]
                        text-[var(--text-primary)]
                    ">
                        CASHVAULT
                    </h2>

                    <div className="
                        mx-auto mt-3
                        h-px w-10
                        bg-[var(--accent)]
                        opacity-70
                    " />

                    <p className="
                        mt-4
                        text-xs font-medium
                        tracking-wide
                        text-[var(--text-muted)]
                    ">
                        {text}
                    </p>

                </div>

                {/* Progress animation */}
                <div className="
                    mt-7 h-[3px] w-32
                    overflow-hidden
                    rounded-full
                    bg-[var(--border)]
                ">
                    <div
                        className="
                            h-full w-1/2
                            rounded-full
                            bg-[var(--accent)]
                            shadow-[0_0_12px_var(--accent)]
                            animate-loading-progress
                        "
                    />
                </div>

                {/* Footer */}
                <p className="
                    mt-5
                    text-[9px]
                    font-medium
                    uppercase
                    tracking-[0.2em]
                    text-[var(--text-disabled)]
                ">
                    Personal finance · Simplified
                </p>

            </div>

            {/* Component animation */}
            <style>{`
                @keyframes loading-progress {
                    0% {
                        transform: translateX(-110%);
                    }
                    100% {
                        transform: translateX(210%);
                    }
                }

                .animate-loading-progress {
                    animation: loading-progress 1.5s
                        ease-in-out infinite;
                }

                @media (prefers-reduced-motion: reduce) {
                    .animate-spin,
                    .animate-pulse,
                    .animate-loading-progress {
                        animation: none !important;
                    }
                }
            `}</style>
        </div>
    );
};

export default Loading;
