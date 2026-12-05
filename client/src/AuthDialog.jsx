import { useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext.jsx";

const EMPTY = { username: "", email: "", password: "" };

export default function AuthDialog({ open, onClose }) {
  const { login, register } = useAuth();
  const dialogRef = useRef(null);
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const d = dialogRef.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const isLogin = mode === "login";

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isLogin) await login({ email: form.email, password: form.password });
      else await register(form);
      setForm(EMPTY);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialogRef} className="auth" onClose={onClose}>
      <form onSubmit={submit}>
        <h2>{isLogin ? "Sign in" : "Create account"}</h2>

        {!isLogin && (
          <label>
            Username
            <input value={form.username} onChange={set("username")} required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]+" autoComplete="username" />
          </label>
        )}
        <label>
          Email
          <input type="email" value={form.email} onChange={set("email")} required autoComplete="email" />
        </label>
        <label>
          Password
          <input type="password" value={form.password} onChange={set("password")} required minLength={8} maxLength={72} autoComplete={isLogin ? "current-password" : "new-password"} />
        </label>

        <p className="form-error" role="alert">{error}</p>

        <div className="auth-actions">
          <button className="btn" disabled={busy}>{isLogin ? "Sign in" : "Create account"}</button>
          <button type="button" className="link" onClick={onClose}>Cancel</button>
        </div>
        <button type="button" className="link" onClick={() => { setMode(isLogin ? "register" : "login"); setError(""); }}>
          {isLogin ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </form>
    </dialog>
  );
}
