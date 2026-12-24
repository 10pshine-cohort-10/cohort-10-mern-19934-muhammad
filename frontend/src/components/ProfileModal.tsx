import { useState } from "react";
import { LogOut, UserRound, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ConfirmDialog } from "./ConfirmDialog";
export function ProfileModal({ onClose }: { onClose: () => void }) {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [signOutTarget, setSignOutTarget] = useState<boolean | null>(null);
  async function signOut(all: boolean) {
    setBusy(true);
    try {
      await logout(all);
      setSignOutTarget(null);
      onClose();
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="profile">
        <header className="editorhead">
          <div>
            <span className="eyebrow">YOUR ACCOUNT</span>
            <h2>Profile</h2>
          </div>
          <button className="icon" onClick={onClose}>
            <X />
          </button>
        </header>
        <div className="profileinfo">
          <strong>{user?.name}</strong>
          <p className="muted">{user?.email}</p>
          <small className="muted">
            Your notes are protected by authenticated sessions.
          </small>
        </div>
        <button
          className="profileaction"
          disabled={busy}
          onClick={() => setSignOutTarget(false)}
        >
          <LogOut size={17} /> Sign out
        </button>
        <button
          className="profileaction"
          disabled={busy}
          onClick={() => setSignOutTarget(true)}
        >
          <UserRound size={17} /> Sign out all devices
        </button>
      </section>
      <ConfirmDialog
        open={signOutTarget !== null}
        title={signOutTarget ? "Sign out all devices?" : "Sign out?"}
        description={
          signOutTarget
            ? "This will end your session on every device. You will need to sign in again."
            : "You will need to sign in again on this device."
        }
        confirmLabel={signOutTarget ? "Sign out all" : "Sign out"}
        tone="accent"
        purpose="signout"
        onClose={() => setSignOutTarget(null)}
        onConfirm={() => {
          if (signOutTarget !== null) return signOut(signOutTarget);
        }}
      />
    </div>
  );
}
