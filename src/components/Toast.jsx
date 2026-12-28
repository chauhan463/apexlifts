import { useEffect } from "react";
import styles from "./Toast.module.css";

export default function Toast({ message, onDone, duration = 2600 }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, duration);
    return () => clearTimeout(t);
  }, [message, onDone, duration]);

  if (!message) return null;

  return (
    <div className={styles.toast} role="status" aria-live="polite">
      <span className={styles.dot} />
      <span>{message}</span>
    </div>
  );
}
