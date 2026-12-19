import { useState } from "react";
import { useLocation, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

export default function Login() {
  const { user, signUp, logIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const goTo = location.state?.from ?? "/";

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  if (user) return <Navigate to={goTo} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const { data, error } = mode === "login" ? await logIn(email, password) : await signUp(email, password);
    setBusy(false);
    if (error) return setMessage({ kind: "problem", text: error.message });
    if (mode === "signup" && !data.session) {
      return setMessage({ kind: "done", text: "Account created. Check your email to confirm it, then log in." });
    }
    navigate(goTo, { replace: true });
  }

  return (
    <section className="auth">
      <h1 className="page-title">{mode === "login" ? "Log in" : "Get a pit pass"}</h1>
      <p className="lede">
        {mode === "login" ? "Log in to bet, register pilots and see your own bets." : "Sign up with an email and a password of at least 6 characters."}
      </p>
      <form onSubmit={handleSubmit} className="auth-form">
        <label>
          Email
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={6}
            value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "One moment…" : mode === "login" ? "Log in" : "Sign up"}
        </button>
        {message && <p className={message.kind} role={message.kind === "problem" ? "alert" : "status"}>{message.text}</p>}
      </form>
      <p className="switch">
        {mode === "login" ? "New to Mos Espa? " : "Already have a pass? "}
        <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(null); }}>
          {mode === "login" ? "Sign up" : "Log in"}
        </button>
      </p>
    </section>
  );
}
