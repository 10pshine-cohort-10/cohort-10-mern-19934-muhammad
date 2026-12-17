import { useState } from "react";
import { LogOut, UserRound, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
export function ProfileModal({ onClose }: { onClose: () => void }) {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  async function signOut(all: boolean) {
    setBusy(true);
    try {
      await logout(all);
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
          onClick={() => void signOut(false)}
        >
          <LogOut size={17} /> Sign out
        </button>
        <button
          className="profileaction"
          disabled={busy}
          onClick={() => void signOut(true)}
        >
          <UserRound size={17} /> Sign out all devices
        </button>
      </section>
    </div>
  );
}
