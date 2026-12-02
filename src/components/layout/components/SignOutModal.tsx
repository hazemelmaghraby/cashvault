import { useState } from "react";
import Button from "../../../components/ui/Button";
import { useAuth } from "../../../context/AuthContext";

type SignOutModalProps = {
  onClose: () => void;
  onSignedOut: () => void;
};

const SignOutModal = ({ onClose, onSignedOut }: SignOutModalProps) => {
  const { logout } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirmSignOut = async () => {
    try {
      setIsSigningOut(true);
      setError(null);
      await logout();
      onSignedOut();
    } catch (signOutError) {
      console.error("Failed to sign out:", signOutError);
      setError("Unable to sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-[var(--text-primary)]">
          Sign Out
        </h3>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Are you sure you want to sign out of CashVault?
        </p>
        {error && (
          <p className="mt-2 text-sm text-red-500" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button
          variant="outline"
          onClick={onClose}
          disabled={isSigningOut}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirmSignOut}
          disabled={isSigningOut}
        >
          {isSigningOut ? "Signing out..." : "Sign Out"}
        </Button>
      </div>
    </div>
  );
};

export default SignOutModal;