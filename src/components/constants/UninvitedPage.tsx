
import { useState, type FormEvent, type ChangeEvent } from "react";

import {
    LogOut,
    LockKeyhole,
    ShieldCheck,
    KeyRound,
    ArrowRight,
    CheckCircle2,
} from "lucide-react";

import Logo from "../../assets/Logo.png";
import { useAuth } from "../../context/AuthContext";

import { useInvitations } from "../../hooks/useInvitations";

const UninvitedPage = () => {
    const { user, logout } = useAuth();

    const [code, setCode] = useState("");
    const [isRedeeming, setIsRedeeming] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const { redeemInvitation } = useInvitations();

    // --------------------------------------------------
    // Format invitation code
    // XXXX-XXXX-XXXX
    // --------------------------------------------------

    const handleCodeChange = (event: ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, "")
            .slice(0, 12);

        const formatted = value.match(/.{1,4}/g)?.join("-") ?? "";

        setCode(formatted);

        if (error) setError("");
    };

    // --------------------------------------------------
    // Redeem invitation
    // --------------------------------------------------

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!user) {
            setError("Your session has expired. Please sign in again.");
            return;
        }

        if (!code.trim()) {
            setError("Please enter your invitation code.");
            return;
        }

        if (code.replace(/-/g, "").length !== 12) {
            setError("Please enter a valid 12-character invitation code.");
            return;
        }

        try {
            setError("");
            setIsRedeeming(true);

            await redeemInvitation(code);
            setSuccess(true);

            // Auth/profile listeners should now detect the active account.
            // Your authentication route guard can redirect to the dashboard.
        } catch (err) {
            console.error("Invitation redemption failed:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong. Please try again."
            );
        } finally {
            setIsRedeeming(false);
        }
    };

    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--background)] px-5 py-12 text-[var(--text-primary)]">

            {/* Background glow */}
            <div className="pointer-events-none absolute left-1/2 top-[-180px] h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.13),transparent_68%)] blur-3xl" />

            <div className="pointer-events-none absolute bottom-[-200px] right-[-150px] h-[400px] w-[400px] rounded-full bg-purple-500/[0.04] blur-[100px]" />

            <div className="relative z-10 w-full max-w-md">

                {/* Brand */}
                <div className="mb-10 flex items-center justify-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center">
                        <img
                            src={Logo}
                            alt="CashVault"
                            className="h-full w-full object-contain"
                        />
                    </div>

                    <span className="text-lg font-bold tracking-tight">
                        CashVault
                    </span>
                </div>

                {/* Main card */}
                <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_30px_100px_rgba(0,0,0,0.35)]">

                    {/* Top accent */}
                    <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent" />

                    <div className="px-6 py-9 sm:px-9 sm:py-10">

                        {/* Icon */}
                        <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)]">
                            {success ? (
                                <CheckCircle2
                                    size={30}
                                    strokeWidth={1.6}
                                    className="text-emerald-400"
                                />
                            ) : (
                                <div className="relative">
                                    <LockKeyhole
                                        size={29}
                                        strokeWidth={1.6}
                                        className="text-[var(--accent)]"
                                    />

                                    <span className="absolute -bottom-1 -right-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--surface)] bg-[var(--accent)]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Heading */}
                        <div className="text-center">

                            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--accent)]">
                                <ShieldCheck size={12} />
                                {success ? "Access granted" : "Invitation required"}
                            </div>

                            <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
                                {success
                                    ? "You're officially in."
                                    : "You're almost in."}
                            </h1>

                            <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-[var(--text-muted)]">
                                {success
                                    ? "Your invitation has been verified and your CashVault account is now active. Welcome aboard."
                                    : "CashVault is currently available by invitation only. Enter your invitation code below to unlock your personal financial space."}
                            </p>
                        </div>

                        {!success && (
                            <>
                                {/* Divider */}
                                <div className="my-8 h-px bg-[var(--border-subtle)]" />

                                {/* Invitation form */}
                                <form onSubmit={handleSubmit}>

                                    <label
                                        htmlFor="invitation-code"
                                        className="mb-2.5 block text-xs font-semibold text-[var(--text-secondary)]"
                                    >
                                        Your invitation code
                                    </label>

                                    <div className="relative">
                                        <KeyRound
                                            size={17}
                                            className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-disabled)]"
                                        />

                                        <input
                                            id="invitation-code"
                                            type="text"
                                            value={code}
                                            onChange={handleCodeChange}
                                            placeholder="XXXX-XXXX-XXXX"
                                            autoComplete="off"
                                            autoCapitalize="characters"
                                            spellCheck={false}
                                            disabled={isRedeeming}
                                            maxLength={14}
                                            className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] pl-11 pr-4 text-sm font-medium tracking-wider text-[var(--text-primary)] outline-none transition placeholder:font-normal placeholder:tracking-normal placeholder:text-[var(--text-disabled)] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 disabled:opacity-50"
                                        />
                                    </div>

                                    {error && (
                                        <p
                                            role="alert"
                                            className="mt-3 flex items-start gap-2 text-xs leading-5 text-red-400"
                                        >
                                            <span className="mt-0.5">●</span>
                                            {error}
                                        </p>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={isRedeeming || code.length !== 14}
                                        className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-bold text-white shadow-[0_8px_25px_rgba(139,92,246,0.15)] transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                                    >
                                        {isRedeeming ? (
                                            <>
                                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                                Verifying invitation...
                                            </>
                                        ) : (
                                            <>
                                                Unlock CashVault
                                                <ArrowRight size={16} />
                                            </>
                                        )}
                                    </button>
                                </form>

                                {/* Help */}
                                <div className="mt-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--background)]/60 p-4">
                                    <p className="text-xs font-semibold text-[var(--text-secondary)]">
                                        Don't have an invitation?
                                    </p>

                                    <p className="mt-1.5 text-xs leading-5 text-[var(--text-muted)]">
                                        CashVault access is currently restricted to invited members. Please contact the person who invited you to obtain your access code.
                                    </p>
                                </div>
                            </>
                        )}

                        {success && (
                            <div className="mt-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
                                <p className="text-sm font-medium text-emerald-400">
                                    Account successfully activated
                                </p>

                                <p className="mt-1 text-xs text-[var(--text-muted)]">
                                    Redirecting you to your dashboard...
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                {/* Footer */}
                <div className="mt-7 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-[10px] text-[var(--text-disabled)]">
                        <LockKeyhole size={12} />
                        Private by design
                    </div>

                    <button
                        type="button"
                        onClick={logout}
                        className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                    >
                        <LogOut size={14} />
                        Sign out
                    </button>
                </div>

                <p className="mt-6 text-center text-[10px] text-[var(--text-disabled)]">
                    © {new Date().getFullYear()} CashVault. All rights reserved.
                </p>
            </div>
        </main>
    );
};

export default UninvitedPage;
