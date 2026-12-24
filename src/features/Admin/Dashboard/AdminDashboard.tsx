
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    collection,
    onSnapshot,
} from "firebase/firestore";

import {
    Users,
    Ticket,
    Activity,
    UserCheck,
    UserX,
    UserPlus,
    ShieldCheck,
    ArrowUpRight,
    Wallet,
    Clock3,
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import { db } from "../../../firebase/firestore";

import type { UserProfile } from "../../Auth/types/userTypes";
import type { UserRole } from "../../../constants/types/RoleTypes";
import type { UserStatus } from "../../Auth/types/userTypes";

import AuthorizationError from "../../../components/constants/AuthorizationError";

type AdminUser = UserProfile;

type NavigationOption = {
    title: string;
    description: string;
    path: string;
    icon: typeof Users;
    roles: UserRole[];
};

const navigationOptions: NavigationOption[] = [
    {
        title: "User Management",
        description: "Browse accounts, inspect profiles, and manage users.",
        path: "/admin/users",
        icon: Users,
        roles: ["owner", "admin"],
    },
    {
        title: "Invitation Management",
        description: "Create, inspect, and manage invitation codes.",
        path: "/admin/invitations",
        icon: Ticket,
        roles: ["owner", "admin"],
    },
    {
        title: "Activity Logs",
        description: "Review administrative and account activity.",
        path: "/admin/activity",
        icon: Activity,
        roles: ["owner", "admin", "moderator"],
    },
];

const statusConfig: {
    status: UserStatus;
    label: string;
    color: string;
    background: string;
}[] = [
    {
        status: "active",
        label: "Active",
        color: "var(--income)",
        background: "var(--income-soft)",
    },
    {
        status: "uninvited",
        label: "Uninvited",
        color: "var(--info)",
        background: "var(--info-soft)",
    },
    {
        status: "suspended",
        label: "Suspended",
        color: "var(--warning)",
        background: "var(--warning-soft)",
    },
    {
        status: "disabled",
        label: "Disabled",
        color: "var(--expense)",
        background: "var(--expense-soft)",
    },
];

const roleConfig: {
    role: UserRole;
    label: string;
}[] = [
    { role: "owner", label: "Owners" },
    { role: "admin", label: "Admins" },
    { role: "moderator", label: "Moderators" },
    { role: "staff", label: "Staff" },
    { role: "user", label: "Users" },
];

function toDate(value: unknown): Date | null {
    if (!value) return null;

    if (
        typeof value === "object" &&
        value !== null &&
        "toDate" in value &&
        typeof value.toDate === "function"
    ) {
        return value.toDate();
    }

    const date = new Date(value as string | number);

    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value: unknown): string {
    const date = toDate(value);

    if (!date) return "Date unavailable";

    return date.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export default function AdminDashboard() {
    const { profile, loading: authLoading } = useAuth();

    const [users, setUsers] = useState<AdminUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const allowedRoles: UserRole[] = [
        "owner",
        "admin",
        "moderator",
    ];

    const canViewDashboard =
        !!profile && allowedRoles.includes(profile.role);

    useEffect(() => {
        if (!canViewDashboard) {
            setUsers([]);
            setLoading(false);
            return;
        }

        setLoading(true);

        const unsubscribe = onSnapshot(
            collection(db, "users"),
            (snapshot) => {
                const result = snapshot.docs.map((item) => ({
                    ...item.data(),
                    uid: item.id,
                })) as AdminUser[];

                setUsers(result);
                setLoading(false);
                setError("");
            },
            (err) => {
                console.error("Admin dashboard users:", err);
                setError("Unable to load account analytics.");
                setLoading(false);
            }
        );

        return unsubscribe;
    }, [canViewDashboard]);

    const stats = useMemo(() => {
        const countStatus = (status: UserStatus) =>
            users.filter((user) => user.status === status).length;

        return {
            total: users.length,
            active: countStatus("active"),
            uninvited: countStatus("uninvited"),
            restricted:
                countStatus("suspended") + countStatus("disabled"),
        };
    }, [users]);

    const roleCounts = useMemo(
        () =>
            roleConfig.map((item) => ({
                ...item,
                count: users.filter(
                    (user) => user.role === item.role
                ).length,
            })),
        [users]
    );

    const recentUsers = useMemo(
        () =>
            [...users]
                .sort((a, b) => {
                    const aDate =
                        toDate(a.createdAt)?.getTime() ?? 0;

                    const bDate =
                        toDate(b.createdAt)?.getTime() ?? 0;

                    return bDate - aDate;
                })
                .slice(0, 5),
        [users]
    );

    const availableOptions = navigationOptions.filter((option) =>
        option.roles.includes(profile?.role ?? "user")
    );

    const firstName = profile?.firstName || "Administrator";

    if (authLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[var(--background)]">
                <div className="text-sm text-[var(--text-muted)]">
                    Loading administration...
                </div>
            </div>
        );
    }

    if (!canViewDashboard) {
        return <AuthorizationError />;
    }

    const statisticCards = [
        {
            label: "Total accounts",
            value: stats.total,
            description: "All registered profiles",
            icon: Users,
            color: "var(--accent)",
            background: "var(--accent-soft)",
        },
        {
            label: "Active accounts",
            value: stats.active,
            description: "Accounts currently active",
            icon: UserCheck,
            color: "var(--income)",
            background: "var(--income-soft)",
        },
        {
            label: "Uninvited accounts",
            value: stats.uninvited,
            description: "Awaiting invitation",
            icon: UserPlus,
            color: "var(--info)",
            background: "var(--info-soft)",
        },
        {
            label: "Restricted accounts",
            value: stats.restricted,
            description: "Suspended or disabled",
            icon: UserX,
            color: "var(--expense)",
            background: "var(--expense-soft)",
        },
    ];

    return (
        <div className="min-h-screen bg-transparent text-[var(--text-primary)]">
            <main className="mx-auto max-w-[1500px] space-y-10 py-2">

                {/* Header */}
                <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
                            <ShieldCheck size={15} />
                            CashVault Administration
                        </div>

                        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                            Welcome back, {firstName}.
                        </h1>

                        <p className="mt-2 text-sm text-[var(--text-muted)]">
                            Here's what's happening across CashVault.
                        </p>
                    </div>

                    <div
                        className={`role-theme role-${profile.role} flex items-center gap-3 self-start rounded-xl border border-[var(--role-accent-border)] bg-[var(--surface)] px-4 py-3 sm:self-auto`}
                    >
                        <div className="role-avatar flex h-9 w-9 items-center justify-center rounded-lg">
                            <ShieldCheck size={18} />
                        </div>

                        <div>
                            <p className="role-accent text-sm font-medium capitalize">
                                {profile.role}
                            </p>

                            <p className="text-[11px] text-[var(--text-muted)]">
                                Administration access
                            </p>
                        </div>
                    </div>
                </header>

                {/* Account overview */}
                <section>
                    <div className="mb-5 flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-semibold">
                                Account overview
                            </h2>

                            <p className="mt-1 text-xs text-[var(--text-muted)]">
                                Live statistics from registered accounts
                            </p>
                        </div>

                        <span
                            className="flex items-center gap-2 text-xs"
                            style={{ color: "var(--income)" }}
                        >
                            <span
                                className="h-1.5 w-1.5 animate-pulse rounded-full"
                                style={{ background: "var(--income)" }}
                            />
                            Live data
                        </span>
                    </div>

                    {error && (
                        <div className="mb-4 rounded-xl border border-[var(--expense-border)] bg-[var(--expense-soft)] p-4 text-sm text-[var(--expense)]">
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {statisticCards.map((item) => {
                            const Icon = item.icon;

                            return (
                                <div
                                    key={item.label}
                                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] transition hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
                                >
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm text-[var(--text-secondary)]">
                                            {item.label}
                                        </p>

                                        <div
                                            className="rounded-xl p-2.5"
                                            style={{
                                                background: item.background,
                                                color: item.color,
                                            }}
                                        >
                                            <Icon size={19} />
                                        </div>
                                    </div>

                                    <div className="mt-5">
                                        <p className="text-3xl font-semibold tabular-nums">
                                            {loading ? (
                                                <span className="text-[var(--text-disabled)]">
                                                    --
                                                </span>
                                            ) : (
                                                item.value.toLocaleString()
                                            )}
                                        </p>

                                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Navigation */}
                <section>
                    <div className="mb-5">
                        <h2 className="text-lg font-semibold">
                            Administration
                        </h2>

                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                            Choose a section to manage CashVault.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {availableOptions.map((option) => {
                            const Icon = option.icon;

                            return (
                                <Link
                                    key={option.path}
                                    to={option.path}
                                    className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 transition duration-200 hover:-translate-y-1 hover:border-[var(--accent-border)] hover:bg-[var(--surface-hover)]"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                                            <Icon size={25} />
                                        </div>

                                        <ArrowUpRight
                                            size={19}
                                            className="text-[var(--text-muted)] transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--accent)]"
                                        />
                                    </div>

                                    <h3 className="mt-6 text-base font-semibold">
                                        {option.title}
                                    </h3>

                                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--text-muted)]">
                                        {option.description}
                                    </p>

                                    <div className="mt-5 flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] transition group-hover:text-[var(--accent)]">
                                        Open section
                                        <ArrowUpRight size={13} />
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </section>

                {/* Lower analytics */}
                <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">

                    {/* Role distribution */}
                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="font-semibold">
                                    Role distribution
                                </h2>

                                <p className="mt-1 text-xs text-[var(--text-muted)]">
                                    Accounts grouped by permission level
                                </p>
                            </div>

                            <Wallet
                                size={19}
                                className="text-[var(--text-muted)]"
                            />
                        </div>

                        <div className="mt-7 space-y-5">
                            {roleCounts.map((item) => {
                                const percentage = stats.total
                                    ? (item.count / stats.total) * 100
                                    : 0;

                                return (
                                    <div
                                        key={item.role}
                                        className={`role-theme role-${item.role}`}
                                    >
                                        <div className="mb-2 flex items-center justify-between">
                                            <span className="role-accent text-sm">
                                                {item.label}
                                            </span>

                                            <span className="text-sm tabular-nums text-[var(--text-primary)]">
                                                {loading ? "--" : item.count}
                                            </span>
                                        </div>

                                        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                                            <div
                                                className="role-accent-background h-full rounded-full transition-all duration-500"
                                                style={{
                                                    width: loading
                                                        ? "0%"
                                                        : `${percentage}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Status distribution */}
                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="font-semibold">
                                    Account status
                                </h2>

                                <p className="mt-1 text-xs text-[var(--text-muted)]">
                                    Current account states
                                </p>
                            </div>

                            <Activity
                                size={19}
                                className="text-[var(--text-muted)]"
                            />
                        </div>

                        <div className="mt-7 space-y-5">
                            {statusConfig.map((item) => {
                                const count = users.filter(
                                    (user) => user.status === item.status
                                ).length;

                                const percentage = stats.total
                                    ? (count / stats.total) * 100
                                    : 0;

                                return (
                                    <div key={item.status}>
                                        <div className="mb-2 flex items-center justify-between">
                                            <span
                                                className="text-sm"
                                                style={{ color: item.color }}
                                            >
                                                {item.label}
                                            </span>

                                            <span className="text-sm tabular-nums text-[var(--text-primary)]">
                                                {loading ? "--" : count}
                                            </span>
                                        </div>

                                        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                                            <div
                                                className="h-full rounded-full transition-all duration-500"
                                                style={{
                                                    width: loading
                                                        ? "0%"
                                                        : `${percentage}%`,
                                                    background: item.color,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Recent registrations */}
                <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                    <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-5">
                        <div>
                            <h2 className="font-semibold">
                                Recent registrations
                            </h2>

                            <p className="mt-1 text-xs text-[var(--text-muted)]">
                                The latest accounts created in CashVault
                            </p>
                        </div>

                        {(profile.role === "owner" || profile.role === "admin") && (
                            <Link
                                to="/admin/users"
                                className="text-xs font-medium text-[var(--accent)] transition hover:text-[var(--accent-hover)]"
                            >
                                View all
                            </Link>
                        )}
                    </div>

                    {loading ? (
                        <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                            Loading accounts...
                        </div>
                    ) : recentUsers.length === 0 ? (
                        <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                            No registered accounts found.
                        </div>
                    ) : (
                        <div className="divide-y divide-[var(--border-subtle)]">
                            {recentUsers.map((item) => (
                                <div
                                    key={item.uid}
                                    className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-[var(--surface-hover)]"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div
                                            className={`role-theme role-${item.role} role-avatar flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold`}
                                        >
                                            {(item.firstName?.[0] || "?").toUpperCase()}
                                            {(item.lastName?.[0] || "").toUpperCase()}
                                        </div>

                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                                                {item.firstName} {item.lastName}
                                            </p>

                                            <p className="truncate text-xs text-[var(--text-muted)]">
                                                {item.email}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="hidden items-center gap-5 sm:flex">
                                        <span
                                            className={`role-theme role-${item.role} role-badge rounded-lg border px-2.5 py-1 text-xs capitalize`}
                                        >
                                            {item.role}
                                        </span>

                                        <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                                            <Clock3 size={13} />
                                            {formatDate(item.createdAt)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <footer className="border-t border-[var(--border-subtle)] pt-5 text-center text-[11px] text-[var(--text-muted)]">
                    CashVault Administration · Secure Control Center
                </footer>
            </main>
        </div>
    );
}