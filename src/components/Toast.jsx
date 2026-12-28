import { useEffect, useRef } from "react";
import styles from "./Toast.module.css";

export default function Toast({ message, onDone, duration = 2600 }) {
  // Kept in a ref so a re-render of the app doesn't restart the countdown.
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => done.current(), duration);
    return () => clearTimeout(t);
  }, [message, duration]);

  if (!message) return null;

  return (
    <div className={styles.toast} role="status" aria-live="polite">
      <span className={styles.dot} />
      <span>{message}</span>
    </div>
  );
}
