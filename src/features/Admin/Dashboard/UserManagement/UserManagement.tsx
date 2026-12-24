import { useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Eye,
    Mail,
    ShieldCheck,
    Users,
    UserRound,
} from "lucide-react";
import {
    collection,
    doc,
    onSnapshot,
    serverTimestamp,
    updateDoc,
} from "firebase/firestore";
import { Link } from "react-router-dom";

import AuthorizationError from "../../../../components/constants/AuthorizationError";
import Button from "../../../../components/ui/Button";
import Input from "../../../../components/ui/Input";
import Modal from "../../../../components/ui/Modal";
import Select from "../../../../components/ui/Select";
import type { UserRole } from "../../../../constants/types/RoleTypes";
import { useAuth } from "../../../../context/AuthContext";
import { db } from "../../../../firebase/firestore";
import { requireServerConnection } from "../../../../firebase/requireServerConnection";
import { useOnlineStatus } from "../../../../hooks/useOnlineStatus";
import type { UserProfile, UserStatus } from "../../../Auth/types/userTypes";

type ManagedUser = UserProfile;
type StatusFilter = UserStatus | "all";
type RoleFilter = UserRole | "all";

const roles: { value: UserRole; label: string }[] = [
    { value: "owner", label: "Owner" },
    { value: "admin", label: "Admin" },
    { value: "moderator", label: "Moderator" },
    { value: "staff", label: "Staff" },
    { value: "user", label: "User" },
];

const statuses: { value: UserStatus; label: string }[] = [
    { value: "active", label: "Active" },
    { value: "uninvited", label: "Uninvited" },
    { value: "suspended", label: "Suspended" },
    { value: "disabled", label: "Disabled" },
];

function toDate(value: unknown): Date | null {
    if (value instanceof Date) return value;

    if (
        typeof value === "object" &&
        value !== null &&
        "toDate" in value &&
        typeof value.toDate === "function"
    ) {
        return value.toDate();
    }

    if (typeof value !== "string" && typeof value !== "number") return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value: unknown): string {
    const date = toDate(value);
    return date
        ? date.toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
              year: "numeric",
          })
        : "Not available";
}

function fullName(user: ManagedUser): string {
    return `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "Unnamed account";
}

function statusStyle(status: UserStatus): string {
    switch (status) {
        case "active":
            return "border-[var(--income)]/20 bg-[var(--income)]/10 text-[var(--income)]";
        case "suspended":
            return "border-[var(--warning)]/20 bg-[var(--warning)]/10 text-[var(--warning)]";
        case "disabled":
            return "border-[var(--expense)]/20 bg-[var(--expense)]/10 text-[var(--expense)]";
        case "uninvited":
            return "border-[var(--info)]/20 bg-[var(--info)]/10 text-[var(--info)]";
    }
}

export default function UserManagement() {
    const { profile, user, loading: authLoading } = useAuth();
    const isOnline = useOnlineStatus();
    const [users, setUsers] = useState<ManagedUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
    const [selectedUid, setSelectedUid] = useState<string | null>(null);
    const [roleDraft, setRoleDraft] = useState<UserRole>("user");
    const [statusDraft, setStatusDraft] = useState<UserStatus>("uninvited");
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");
    const [saveSuccess, setSaveSuccess] = useState("");

    const canAccess = profile?.role === "admin" || profile?.role === "owner";
    const isOwner = profile?.role === "owner";

    useEffect(() => {
        if (!canAccess) return;

        const unsubscribe = onSnapshot(
            collection(db, "users"),
            (snapshot) => {
                setUsers(
                    snapshot.docs.map((item) => ({
                        ...item.data(),
                        uid: item.id,
                    })) as ManagedUser[],
                );
                setError("");
                setLoading(false);
            },
            (snapshotError) => {
                console.error("User management account load failed:", snapshotError);
                setError("Unable to load accounts. Check your connection and permissions.");
                setLoading(false);
            },
        );

        return unsubscribe;
    }, [canAccess]);

    const filteredUsers = useMemo(() => {
        const query = search.trim().toLowerCase();

        return [...users]
            .filter((item) => {
                const matchesSearch =
                    !query ||
                    fullName(item).toLowerCase().includes(query) ||
                    (item.email ?? "").toLowerCase().includes(query) ||
                    item.uid.toLowerCase().includes(query);
                const matchesStatus =
                    statusFilter === "all" || item.status === statusFilter;
                const matchesRole =
                    roleFilter === "all" || item.role === roleFilter;

                return matchesSearch && matchesStatus && matchesRole;
            })
            .sort(
                (a, b) =>
                    (toDate(b.createdAt)?.getTime() ?? 0) -
                    (toDate(a.createdAt)?.getTime() ?? 0),
            );
    }, [users, search, statusFilter, roleFilter]);

    const selectedUser = users.find((item) => item.uid === selectedUid) ?? null;
    const accountCounts = useMemo(
        () => ({
            total: users.length,
            active: users.filter((item) => item.status === "active").length,
            uninvited: users.filter((item) => item.status === "uninvited").length,
            restricted: users.filter(
                (item) => item.status === "suspended" || item.status === "disabled",
            ).length,
        }),
        [users],
    );

    const canManageSelected = Boolean(
        selectedUser &&
            user &&
            profile &&
            selectedUser.uid !== user.uid &&
            (isOwner || (selectedUser.role !== "owner" && selectedUser.role !== "admin")),
    );

    const openProfile = (item: ManagedUser) => {
        setSelectedUid(item.uid);
        setRoleDraft(item.role ?? "user");
        setStatusDraft(item.status ?? "uninvited");
        setSaveError("");
        setSaveSuccess("");
    };

    const closeProfile = () => {
        if (saving) return;
        setSelectedUid(null);
        setSaveError("");
        setSaveSuccess("");
    };

    const saveChanges = async () => {
        if (!selectedUser || !user || !profile || !canManageSelected) return;

        setSaving(true);
        setSaveError("");
        setSaveSuccess("");

        try {
            const updates = {
                status: statusDraft,
                updatedAt: serverTimestamp(),
                ...(isOwner ? { role: roleDraft } : {}),
            };
            await requireServerConnection(user.uid);
            await updateDoc(doc(db, "users", selectedUser.uid), updates);
            setSaveSuccess("Account updated successfully.");
        } catch (saveFailure) {
            console.error("User management account update failed:", saveFailure);
            setSaveError(
                saveFailure instanceof Error
                    ? saveFailure.message
                    : "Unable to update this account.",
            );
        } finally {
            setSaving(false);
        }
    };

    if (authLoading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center text-sm text-[var(--text-muted)]">
                Loading user management...
            </div>
        );
    }

    if (!canAccess) return <AuthorizationError />;

    const statCards = [
        { label: "Total accounts", value: accountCounts.total, color: "var(--accent)", icon: Users },
        { label: "Active", value: accountCounts.active, color: "var(--income)", icon: CheckCircle2 },
        { label: "Uninvited", value: accountCounts.uninvited, color: "var(--info)", icon: UserRound },
        { label: "Restricted", value: accountCounts.restricted, color: "var(--expense)", icon: ShieldCheck },
    ];

    return (
        <main className="mx-auto max-w-[1500px] space-y-7 py-2 text-[var(--text-primary)]">
            <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <Link
                        to="/admin/dashboard"
                        className="mb-5 inline-flex items-center gap-2 text-sm text-[var(--text-muted)] transition hover:text-[var(--accent)]"
                    >
                        <ArrowLeft size={16} />
                        Admin dashboard
                    </Link>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                        <ShieldCheck size={15} />
                        Account administration
                    </div>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                        User management
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)]">
                        Browse accounts, inspect profiles, and manage account access.
                    </p>
                </div>
                <div className={`role-theme role-${profile.role} flex items-center gap-3 self-start rounded-xl border border-[var(--role-accent-border)] bg-[var(--surface)] px-4 py-3`}>
                    <div className="role-avatar flex h-9 w-9 items-center justify-center rounded-lg">
                        <ShieldCheck size={18} />
                    </div>
                    <div>
                        <p className="role-accent text-sm font-medium capitalize">{profile.role}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">Management access</p>
                    </div>
                </div>
            </header>

            <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {statCards.map((item) => {
                    const Icon = item.icon;
                    return (
                        <div
                            key={item.label}
                            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xs text-[var(--text-secondary)] sm:text-sm">{item.label}</p>
                                <Icon size={18} style={{ color: item.color }} />
                            </div>
                            <p className="mt-4 text-2xl font-semibold tabular-nums sm:text-3xl">
                                {loading ? "—" : item.value.toLocaleString()}
                            </p>
                        </div>
                    );
                })}
            </section>

            <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="border-b border-[var(--border)] p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <h2 className="font-semibold">Accounts</h2>
                            <p className="mt-1 text-xs text-[var(--text-muted)]">
                                {loading ? "Loading accounts..." : `${filteredUsers.length} of ${users.length} accounts`}
                            </p>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_170px_170px] lg:w-[min(100%,760px)]">
                            <Input
                                aria-label="Search accounts"
                                placeholder="Search name, email, or ID"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                            />
                            <Select
                                aria-label="Filter by role"
                                value={roleFilter}
                                onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
                                options={[
                                    { value: "all", label: "All roles" },
                                    ...roles,
                                ]}
                            />
                            <Select
                                aria-label="Filter by status"
                                value={statusFilter}
                                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
                                options={[
                                    { value: "all", label: "All statuses" },
                                    ...statuses,
                                ]}
                            />
                        </div>
                    </div>
                </div>

                {error && (
                    <div role="alert" className="m-4 rounded-xl border border-[var(--expense)]/20 bg-[var(--expense)]/5 p-4 text-sm text-[var(--expense)]">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="p-12 text-center text-sm text-[var(--text-muted)]">Loading accounts...</div>
                ) : filteredUsers.length === 0 ? (
                    <div className="p-12 text-center">
                        <Users className="mx-auto text-[var(--text-muted)]" size={28} />
                        <p className="mt-3 text-sm font-medium">No accounts found</p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                            Try another search or adjust the filters.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-[var(--border-subtle)]">
                        {filteredUsers.map((item) => (
                            <article
                                key={item.uid}
                                className="flex flex-col gap-4 p-4 transition hover:bg-[var(--surface-hover)] sm:flex-row sm:items-center sm:justify-between sm:px-5"
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <div className={`role-theme role-${item.role ?? "user"} role-avatar flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-semibold`}>
                                        {`${item.firstName?.[0] ?? ""}${item.lastName?.[0] ?? ""}`.toUpperCase() || "?"}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold">{fullName(item)}</p>
                                        <p className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-xs text-[var(--text-muted)]">
                                            <Mail size={13} className="shrink-0" />
                                            <span className="truncate">{item.email || "No email address"}</span>
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                                    <span className={`role-theme role-${item.role ?? "user"} role-badge rounded-lg border px-2.5 py-1 text-xs capitalize`}>
                                        {item.role ?? "user"}
                                    </span>
                                    <span className={`rounded-lg border px-2.5 py-1 text-xs capitalize ${statusStyle(item.status ?? "uninvited")}`}>
                                        {item.status ?? "uninvited"}
                                    </span>
                                    <span className="hidden items-center gap-1.5 px-2 text-xs text-[var(--text-muted)] md:flex">
                                        <CalendarDays size={13} />
                                        {formatDate(item.createdAt)}
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="small"
                                        leftIcon={<Eye size={14} />}
                                        onClick={() => openProfile(item)}
                                    >
                                        Inspect
                                    </Button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            <Modal
                isOpen={Boolean(selectedUser)}
                onClose={closeProfile}
                title="Account profile"
            >
                {selectedUser && (
                    <div className="space-y-5">
                        <div className="flex items-center gap-3">
                            <div className={`role-theme role-${selectedUser.role ?? "user"} role-avatar flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-semibold`}>
                                {`${selectedUser.firstName?.[0] ?? ""}${selectedUser.lastName?.[0] ?? ""}`.toUpperCase() || "?"}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate font-semibold">{fullName(selectedUser)}</p>
                                <p className="truncate text-sm text-[var(--text-muted)]">{selectedUser.email || "No email address"}</p>
                            </div>
                        </div>

                        <dl className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border)] px-4">
                            <div className="flex justify-between gap-3 py-3 text-sm">
                                <dt className="text-[var(--text-muted)]">User ID</dt>
                                <dd className="max-w-[65%] break-all text-right font-mono text-xs">{selectedUser.uid}</dd>
                            </div>
                            <div className="flex justify-between gap-3 py-3 text-sm">
                                <dt className="text-[var(--text-muted)]">Currency</dt>
                                <dd>{selectedUser.currency || "Not set"}</dd>
                            </div>
                            <div className="flex justify-between gap-3 py-3 text-sm">
                                <dt className="flex items-center gap-1.5 text-[var(--text-muted)]"><CalendarDays size={14} />Joined</dt>
                                <dd>{formatDate(selectedUser.createdAt)}</dd>
                            </div>
                            <div className="flex justify-between gap-3 py-3 text-sm">
                                <dt className="flex items-center gap-1.5 text-[var(--text-muted)]"><Clock3 size={14} />Last updated</dt>
                                <dd>{formatDate(selectedUser.updatedAt)}</dd>
                            </div>
                        </dl>

                        {canManageSelected ? (
                            <div className="space-y-4 border-t border-[var(--border)] pt-4">
                                <h3 className="text-sm font-semibold">Manage account</h3>
                                {isOwner && (
                                    <Select
                                        label="Role"
                                        value={roleDraft}
                                        onChange={(event) => setRoleDraft(event.target.value as UserRole)}
                                        options={roles}
                                        disabled={saving}
                                    />
                                )}
                                <Select
                                    label="Account status"
                                    value={statusDraft}
                                    onChange={(event) => setStatusDraft(event.target.value as UserStatus)}
                                    options={statuses}
                                    disabled={saving}
                                />
                                {!isOwner && (
                                    <p className="text-xs text-[var(--text-muted)]">
                                        Only Owners can change account roles. Admins can manage status for non-admin accounts.
                                    </p>
                                )}
                                {saveError && <p role="alert" className="text-sm text-[var(--expense)]">{saveError}</p>}
                                {saveSuccess && <p role="status" className="text-sm text-[var(--income)]">{saveSuccess}</p>}
                                {!isOnline && (
                                    <p className="text-sm text-[var(--text-muted)]">
                                        Account changes require an internet connection.
                                    </p>
                                )}
                                <div className="flex justify-end gap-2">
                                    <Button type="button" variant="outline" onClick={closeProfile} disabled={saving}>
                                        Close
                                    </Button>
                                    <Button type="button" onClick={saveChanges} Loading={saving || !isOnline} disabled={saving || !isOnline}>
                                        {saving ? "Saving..." : "Save changes"}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/40 p-3 text-xs leading-relaxed text-[var(--text-muted)]">
                                {selectedUser.uid === user?.uid
                                    ? "Your own account is read-only here."
                                    : "This account is protected. Only an Owner can manage admin or owner accounts."}
                            </div>
                        )}
                    </div>
                )}
            </Modal>
        </main>
    );
}