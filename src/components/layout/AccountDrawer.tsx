
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  ShieldCheck,
  Settings,
  LogOut,
  X,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { usePermissions } from "../../hooks/usePermissions";
import { ROUTES } from "../../utils/Routes";
import Modal from "../ui/Modal";
import SignOutModal from "./components/SignOutModal";

type AccountDrawerProps = {
  open: boolean;
  onClose: () => void;
};

const AccountDrawer = ({ open, onClose }: AccountDrawerProps) => {
  const { profile, user } = useAuth();
  const { can } = usePermissions();
  const navigate = useNavigate();

  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  const firstName = profile?.firstName ?? "User";
  const lastName = profile?.lastName ?? "";
  const fullName = `${firstName} ${lastName}`.trim();

  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

  const role = profile?.role ?? "user";

  const roleStyles: Record<string, string> = {
    user: "from-slate-500 to-slate-700",
    moderator: "from-blue-500 to-indigo-600",
    staff: "from-emerald-500 to-teal-600",
    admin: "from-amber-400 to-orange-600",
    owner: "from-yellow-300 via-amber-500 to-orange-600",
  };

  const roleColors: Record<string, string> = {
    user: "text-slate-400",
    moderator: "text-blue-400",
    staff: "text-emerald-400",
    admin: "text-amber-400",
    owner: "text-amber-300",
  };

  const roleLabels: Record<string, string> = {
    user: "User",
    moderator: "Moderator",
    staff: "Staff",
    admin: "Administrator",
    owner: "Owner",
  };

  const goTo = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close account drawer"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
        className={`
          fixed inset-0 z-[100]
          bg-black/60 backdrop-blur-[3px]
          transition-opacity duration-300
          ${open
            ? "visible opacity-100"
            : "invisible pointer-events-none opacity-0"
          }
        `}
      />

      {/* Drawer */}
      <aside
        aria-label="Account menu"
        aria-hidden={!open}
        className={`
          fixed right-0 top-0 z-[110]
          flex h-[100dvh] w-[min(360px,88vw)] flex-col
          border-l border-[var(--border)]
          bg-[var(--surface)]
          shadow-[-20px_0_60px_rgba(0,0,0,0.4)]
          transition-transform duration-300
          ease-[cubic-bezier(0.22,1,0.36,1)]
          ${open
            ? "translate-x-0"
            : "translate-x-full pointer-events-none"
          }
        `}
      >
        {/* Header */}
        <div className="flex h-16 items-center justify-between border-b border-[var(--border)] px-5">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Account
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Manage your account
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            tabIndex={open ? 0 : -1}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X size={19} />
          </button>
        </div>

        {/* User profile */}
        <div className="relative overflow-hidden border-b border-[var(--border)] p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[var(--accent)]/10 blur-3xl" />

          <div className="relative flex items-center gap-4">
            <div className={`
              flex h-14 w-14 shrink-0 items-center justify-center
              rounded-2xl bg-gradient-to-br text-lg font-bold text-white
              shadow-lg
              ${roleStyles[role] ?? roleStyles.user}
            `}>
              {initials || "U"}
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                {fullName}
              </h3>

              <p className="truncate text-xs text-[var(--text-muted)]">
                {user?.email}
              </p>

              <span className={`mt-1 inline-block text-[10px] font-semibold ${roleColors[role] ?? roleColors.user}`}>
                {roleLabels[role] ?? "User"}
              </span>
            </div>
          </div>
        </div>

        {/* Account actions */}
        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          <p className="mb-3 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
            Account
          </p>

          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={() => goTo(ROUTES.profile)}
            className="group flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-[var(--surface-elevated)]"
          >
            <UserRound size={19} className="text-[var(--text-muted)]" />
            <span className="flex-1 text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
              My Profile
            </span>
            <ChevronRight size={16} className="text-[var(--text-muted)]" />
          </button>

          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={() => goTo(ROUTES.settings)}
            className="group flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-[var(--surface-elevated)]"
          >
            <Settings size={19} className="text-[var(--text-muted)]" />
            <span className="flex-1 text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
              Settings
            </span>
            <ChevronRight size={16} className="text-[var(--text-muted)]" />
          </button>

          {can("manage_users") && (
            <>
              <div className="my-4 border-t border-[var(--border)]" />

              <p className="mb-3 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
                Administration
              </p>

              <button
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={() => goTo(ROUTES.adminDashboard)}
                className="group flex w-full items-center gap-3 rounded-xl border border-amber-500/10 bg-amber-500/[0.04] p-3 text-left transition hover:bg-amber-500/10"
              >
                <ShieldCheck size={19} className="text-amber-500" />
                <span className="flex-1 text-sm font-medium text-amber-500">
                  Admin Dashboard
                </span>
                <ChevronRight size={16} className="text-amber-500/60" />
              </button>
            </>
          )}
        </div>

        {/* Sign out */}
        <div className="border-t border-[var(--border)] p-4">
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={() => {
              onClose();
              setLogoutModalOpen(true);
            }}
            className="flex w-full items-center gap-3 rounded-xl p-3 text-sm font-medium text-red-400 transition hover:bg-red-500/10 active:scale-[0.98]"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      <Modal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="Confirm Sign Out"
      >
        <SignOutModal
          onClose={() => setLogoutModalOpen(false)}
          onSignedOut={() => {
            setLogoutModalOpen(false);
            onClose();
          }}
        />
      </Modal>
    </>
  );
};

export default AccountDrawer;