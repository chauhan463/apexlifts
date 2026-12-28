import { useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";
import styles from "./Auth.module.css";

export default function Auth({ onBack, reason }) {
  const [mode, setMode]           = useState("signin"); // "signin" | "signup" | "forgot"
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");
  const [checkEmail, setCheckEmail] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !password) { setError("Enter both email and password."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }

    if (!isSupabaseConfigured || !supabase) {
      setError("Sign-in isn't available right now. You can keep using the app without an account.");
      return;
    }

    setLoading(true);
    const { data, error: authError } =
      mode === "signup"
        ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
        : await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (authError) { setError(authError.message); return; }

    // Supabase projects default to requiring email confirmation before a
    // session is issued — signUp succeeds but returns no session in that case.
    if (mode === "signup" && !data.session) {
      setCheckEmail(true);
    }
    // Otherwise onAuthStateChange (wired up in App.jsx) picks up the session automatically.
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError("");
    if (!email) { setError("Enter your email first."); return; }

    if (!isSupabaseConfigured || !supabase) {
      setError("Sign-in isn't available right now.");
      return;
    }

    setLoading(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    setLoading(false);

    if (resetError) { setError(resetError.message); return; }
    setResetSent(true);
  };

  if (checkEmail) {
    return (
      <div className={styles.wrap}>
        <div className={styles.eyebrow}>Apex.Lifts</div>
        <h1 className={styles.h1}>Check your email</h1>
        <p className={styles.body}>
          We sent a confirmation link to <strong>{email}</strong>. Click it, then come back and log in.
        </p>
        <button className="btn btn-ghost" onClick={() => { setCheckEmail(false); setMode("signin"); }}>
          ← Back to log in
        </button>
      </div>
    );
  }

  if (mode === "forgot") {
    if (resetSent) {
      return (
        <div className={styles.wrap}>
          <div className={styles.eyebrow}>Apex.Lifts</div>
          <h1 className={styles.h1}>Check your email</h1>
          <p className={styles.body}>
            We sent a password reset link to <strong>{email}</strong>. Click it to set a new password.
          </p>
          <button className="btn btn-ghost" onClick={() => { setResetSent(false); setMode("signin"); setError(""); }}>
            ← Back to log in
          </button>
        </div>
      );
    }

    return (
      <div className={styles.wrap}>
        <div className={styles.eyebrow}>Apex.Lifts</div>
        <h1 className={styles.h1}>Reset your password</h1>
        <p className={styles.sub}>Enter your email and we'll send you a reset link.</p>

        <form className={styles.form} onSubmit={handleForgotPassword}>
          <div className="field">
            <label>Email</label>
            <input
              type="email" autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          {error && <div className={styles.err}>{error}</div>}

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? <><span className={styles.spinner} /> Sending…</> : "Send reset link →"}
          </button>
        </form>

        <button className={styles.switchMode} onClick={() => { setMode("signin"); setError(""); }}>
          ← Back to log in
        </button>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.eyebrow}>Apex.Lifts · Free Fitness Tool</div>
      <h1 className={styles.h1}>
        <span className={styles.line1}>Stop guessing.</span>
        <span className={styles.accent}>Start progressing.</span>
      </h1>
      <p className={styles.sub}>
        {reason || (mode === "signup" ? "Create your free account to save & sync" : "Log in to your account")}
      </p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className="field">
          <label>Email</label>
          <input
            type="email" autoComplete="email"
            value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="field">
          <label>Password</label>
          <input
            type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
          />
        </div>

        {error && <div className={styles.err}>{error}</div>}

        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading
            ? <><span className={styles.spinner} /> {mode === "signup" ? "Creating account…" : "Logging in…"}</>
            : (mode === "signup" ? "Create account →" : "Log in →")}
        </button>
      </form>

      {mode === "signin" && (
        <button className={styles.switchMode} onClick={() => { setMode("forgot"); setError(""); }}>
          Forgot password?
        </button>
      )}

      <button
        className={styles.switchMode}
        onClick={() => { setMode((m) => (m === "signup" ? "signin" : "signup")); setError(""); }}
      >
        {mode === "signup" ? "Already have an account? Log in" : "New here? Create an account"}
      </button>

      {onBack && (
        <button type="button" className={styles.switchMode} onClick={onBack}>
          ← Back without signing in
        </button>
      )}

      <p className={styles.trust}>
        Your data is private to your account, secured with row-level access control — never shared or sold.
      </p>
    </div>
  );
}
