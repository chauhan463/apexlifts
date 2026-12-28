import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { isSoundOn, setSoundOn, playRestOver } from "../utils/restSound";
import styles from "./RestTimer.module.css";

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// Countdown bar between sets. Give it a new `key` to start a fresh rest.
export default function RestTimer({ seconds, onClose }) {
  // Works from an end time, so it stays right if the phone pauses the page.
  const [endsAt, setEndsAt] = useState(() => Date.now() + seconds * 1000);
  const [now, setNow]       = useState(() => Date.now());
  const [sound, setSound]   = useState(isSoundOn);

  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const over = left === 0;

  useEffect(() => {
    if (over) {
      playRestOver();
      const t = setTimeout(onClose, 6000);
      return () => clearTimeout(t);
    }
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
    // onClose only clears the timer, so a new function each render doesn't matter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  const adjust = (delta) => {
    setEndsAt((end) => end + delta * 1000);
    setNow(Date.now());
  };

  const toggleSound = () => {
    setSoundOn(!sound);
    setSound(!sound);
  };

  // Rendered on the body because the page's entry animation breaks fixed positioning.
  return createPortal(
    <div className={`${styles.bar} ${over ? styles.over : ""}`} role="group" aria-label="Rest timer">
      <div className={styles.time}>
        <span className={styles.label}>Rest</span>
        <span className={styles.clock} role="timer">{clock(left)}</span>
      </div>
      <span className={styles.srOnly} role="status">{over ? "Rest over" : ""}</span>
      {over ? (
        <span className={styles.msg}>Time for your next set</span>
      ) : (
        <div className={styles.btns}>
          <button type="button" onClick={() => adjust(-15)} aria-label="15 seconds less">−15</button>
          <button type="button" onClick={() => adjust(15)} aria-label="15 seconds more">+15</button>
          <button type="button" onClick={toggleSound} aria-pressed={sound} aria-label="Sound when rest ends">
            {sound ? "🔔" : "🔕"}
          </button>
        </div>
      )}
      <button type="button" className={styles.skip} onClick={onClose}>{over ? "Close" : "Skip"}</button>
    </div>,
    document.body
  );
}
