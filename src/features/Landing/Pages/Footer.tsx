
import Logo from "../../../assets/Logo.png";

const Footer = () => {
  return (
    <footer className="border-t border-[var(--border-subtle)]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center">
            <img
              src={Logo}
              alt="CashVault logo"
              className="h-full w-full object-contain"
            />
          </div>

          <span className="text-sm font-bold">
            CashVault
          </span>
        </div>

        <p className="text-xs text-[var(--text-disabled)]">
          © {new Date().getFullYear()} CashVault. All rights reserved.
        </p>

        <p className="text-xs text-[var(--text-disabled)]">
          Personal finance, made simpler.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
