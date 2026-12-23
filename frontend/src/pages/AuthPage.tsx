import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layers3, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegister) await register(name.trim(), email.trim(), password);
      else await login(email.trim(), password);
      navigate("/app", { replace: true });
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data
          ?.message || "Unable to connect. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <section className="story">
        <div className="brand">
          <span className="mark">
            <Layers3 size={19} />
          </span>{" "}
          notesmesh
        </div>
        <div>
          <span className="eyebrow">YOUR IDEAS, CONNECTED</span>
          <h1>
            A little more space
            <br />
            for <em>big thinking.</em>
          </h1>
          <p>
            Collect the sparks, connect the dots, and keep your best thinking
            close.
          </p>
        </div>
        <small className="muted">NOTESMESH / THINK CLEARLY</small>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <span className="eyebrow">
            {isRegister ? "START YOUR SPACE" : "WELCOME BACK"}
          </span>
          <h2>{isRegister ? "Create your account" : "Sign in to NotesMesh"}</h2>
          <p className="muted">
            {isRegister
              ? "A fresh home for everything on your mind."
              : "Your ideas have been waiting for you."}
          </p>
          <form onSubmit={submit}>
            {isRegister && (
              <label>
                Your name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  minLength={2}
                  maxLength={60}
                  required
                  placeholder="Your name"
                />
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <div className="password">
                <input
                  type={visible ? "text" : "password"}
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={isRegister ? 10 : 1}
                  required
                  placeholder={
                    isRegister ? "At least 10 characters" : "Your password"
                  }
                />
                <button
                  type="button"
                  onClick={() => setVisible((v) => !v)}
                  aria-label="Toggle password visibility"
                >
                  {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            <button className="primary full" disabled={busy}>
              {busy
                ? "Please wait…"
                : isRegister
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>
          <p className="auth-switch">
            {isRegister ? "Already have an account?" : "New to NotesMesh?"}{" "}
            <Link to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>
          <p className="auth-switch">
            <ShieldCheck size={14} /> Your notes are private to your account.
          </p>
        </div>
      </section>
    </main>
  );
}
