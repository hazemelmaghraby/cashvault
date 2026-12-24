
import { useState } from "react";
import {
    Copy,
    Plus,
    Check,
    Clock,
    ShieldCheck,
} from "lucide-react";

import { useInvitations } from "../hooks/useInvitations";
import AuthorizationError from "../components/constants/AuthorizationError";
import Button from "../components/ui/Button";
import { useOnlineStatus } from "../hooks/useOnlineStatus";

const InvitationsPage = () => {
    const {
        invitations,
        loading,
        canManageInvitations,
        generateInvitation,
    } = useInvitations();

    const [generating, setGenerating] = useState(false);
    const [copiedCode, setCopiedCode] = useState<string | null>(null);
    const [error, setError] = useState("");
    const isOnline = useOnlineStatus();

    if (!canManageInvitations) {
        return <AuthorizationError />;
    }

    const handleGenerate = async () => {
        try {
            setGenerating(true);
            setError("");

            const invitation = await generateInvitation();

            await navigator.clipboard.writeText(invitation.code);
            setCopiedCode(invitation.code);
        } catch (error) {
            console.error("Invitation generation failed:", error);

            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong."
            );
        } finally {
            setGenerating(false);
        }
    };

    const handleCopy = async (code: string) => {
        try {
            await navigator.clipboard.writeText(code);
            setCopiedCode(code);

            setTimeout(() => {
                setCopiedCode(null);
            }, 2000);
        } catch {
            setError("Unable to copy invitation code.");
        }
    };

    const availableCount = invitations.filter(
        (invitation) => invitation.status === "available"
    ).length;

    const usedCount = invitations.filter(
        (invitation) => invitation.status === "used"
    ).length;

    return (
        <div className="space-y-8 pb-20 md:pb-0">

            {/* Header */}
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <div className="mb-2 flex items-center gap-2 text-[var(--accent)]">
                        <ShieldCheck size={18} />

                        <span className="text-xs font-semibold uppercase tracking-[0.2em]">
                            Access Management
                        </span>
                    </div>

                    <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                        Invitations
                    </h1>

                    <p className="mt-2 text-sm text-[var(--text-muted)] sm:text-base">
                        Generate and manage invitation codes.
                    </p>
                </div>

                <Button
                    onClick={handleGenerate}
                    disabled={generating || !isOnline}
                    size="large"
                    leftIcon={<Plus size={18} />}
                    className="w-full sm:w-auto"
                >
                    {generating ? "Generating..." : "Generate Code"}
                </Button>
            </div>
            {!isOnline && (
                <p className="text-sm text-[var(--expense)]">
                    Invitation management requires an internet connection.
                </p>
            )}

            {/* Error */}
            {error && (
                <div className="rounded-xl border border-[var(--expense-border)] bg-[var(--expense-soft)] px-4 py-3 text-sm text-[var(--expense)]">
                    {error}
                </div>
            )}

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
                    <p className="text-sm text-[var(--text-secondary)]">
                        Total invitations
                    </p>

                    <p className="mt-3 text-3xl font-bold text-[var(--text-primary)]">
                        {invitations.length}
                    </p>
                </div>

                <div className="rounded-2xl border border-[var(--income-border)] bg-[var(--income-soft)] p-5 shadow-sm">
                    <p className="text-sm text-[var(--text-secondary)]">
                        Available
                    </p>

                    <p className="mt-3 text-3xl font-bold text-[var(--income)]">
                        {availableCount}
                    </p>
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
                    <p className="text-sm text-[var(--text-secondary)]">
                        Used
                    </p>

                    <p className="mt-3 text-3xl font-bold text-[var(--text-secondary)]">
                        {usedCount}
                    </p>
                </div>

            </div>

            {/* Invitations List */}
            <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">

                <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] px-5 py-5 sm:px-6">
                    <div>
                        <h2 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                            Generated codes
                        </h2>

                        <p className="mt-1 text-sm text-[var(--text-muted)]">
                            All invitation codes and their current status.
                        </p>
                    </div>

                    <span className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
                        {invitations.length} codes
                    </span>
                </div>

                {loading ? (
                    <div className="p-10 text-center text-sm text-[var(--text-muted)]">
                        Loading invitations...
                    </div>
                ) : invitations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-5 py-16 text-center sm:px-6">
                        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--accent)]">
                            <ShieldCheck size={28} />
                        </div>

                        <h3 className="font-semibold text-[var(--text-primary)]">
                            No invitations yet
                        </h3>

                        <p className="mt-2 max-w-sm text-sm text-[var(--text-muted)]">
                            Generate your first invitation code to start
                            inviting new members.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-[var(--border)]">
                        {invitations.map((invitation) => {
                            const isUsed =
                                invitation.status === "used";

                            return (
                                <div
                                    key={invitation.codeId}
                                    className="flex flex-col gap-4 px-5 py-5 transition-colors duration-200 hover:bg-[var(--surface-hover)] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                                >
                                    <div className="min-w-0 space-y-2">
                                        <div className="flex flex-wrap items-center gap-3">
                                            <code className="text-base font-semibold tracking-wider text-[var(--text-primary)]">
                                                {invitation.code}
                                            </code>

                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                                                    isUsed
                                                        ? "border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]"
                                                        : "border border-[var(--income-border)] bg-[var(--income-soft)] text-[var(--income)]"
                                                }`}
                                            >
                                                {isUsed ? (
                                                    <Check size={12} />
                                                ) : (
                                                    <Clock size={12} />
                                                )}

                                                {isUsed ? "Used" : "Available"}
                                            </span>
                                        </div>

                                        <p className="text-xs text-[var(--text-muted)]">
                                            ID: {invitation.codeId}
                                        </p>

                                        {invitation.createdAt && (
                                            <p className="text-xs text-[var(--text-muted)]">
                                                Created{" "}
                                                {invitation.createdAt
                                                    .toDate()
                                                    .toLocaleString()}
                                            </p>
                                        )}

                                        {isUsed && (
                                            <p className="text-xs text-[var(--text-muted)]">
                                                Redeemed by: {invitation.usedBy}
                                            </p>
                                        )}
                                    </div>

                                    {!isUsed && (
                                        <Button
                                            onClick={() =>
                                                handleCopy(invitation.code)
                                            }
                                            variant="outline"
                                            size="small"
                                            leftIcon={
                                                copiedCode === invitation.code
                                                    ? <Check size={15} />
                                                    : <Copy size={15} />
                                            }
                                            className="w-full shrink-0 sm:w-auto"
                                        >
                                            {copiedCode === invitation.code ? (
                                                "Copied"
                                            ) : (
                                                "Copy code"
                                            )}
                                        </Button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
};

export default InvitationsPage;
