
import { Link } from "react-router-dom";
import type { WebDevice } from "../platform/platformTypes";
import Logo from "../../../assets/Logo.png"

interface NavbarProps {
  device: WebDevice | null;
}

const Navbar = ({ device }: NavbarProps) => {
  const isMobile = device === "mobile";

  return (
    <header className="relative z-20 border-b border-[var(--border-subtle)]">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center">
            <img
              src={Logo}
              alt="CashVault logo"
              className="h-full w-full object-contain"
            />
          </div>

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
  );
};

export default Navbar;
