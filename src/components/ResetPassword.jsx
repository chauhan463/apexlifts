import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import styles from "./Auth.module.css";

export default function ResetPassword({ onDone }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (password !== confirm) { setError("Passwords don't match."); return; }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) { setError(updateError.message); return; }
    onDone();
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.eyebrow}>Apex.Lifts</div>
      <h1 className={styles.h1}>Set a new password</h1>
      <p className={styles.sub}>Choose a new password for your account.</p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className="field">
          <label>New password</label>
          <input
            type="password" autoComplete="new-password"
            value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
          />
        </div>
        <div className="field">
          <label>Confirm password</label>
          <input
            type="password" autoComplete="new-password"
            value={confirm} onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter your new password"
          />
        </div>

        {error && <div className={styles.err}>{error}</div>}

        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? <><span className={styles.spinner} /> Updating…</> : "Update password →"}
        </button>
      </form>
    </div>
  );
}
