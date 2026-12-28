import { useState } from "react";
import { useCheckIn } from "../hooks/useCheckIn";
import { daysSince, explainCheckIn, findStall, MIN_DAYS } from "../utils/recalibrate";
import { todayISO } from "../utils/workoutLog";
import styles from "./CheckInBanner.module.css";

const laterKey = (userId) => `apexlifts_checkin_later_${userId}`;

function readLater(userId) {
  try {
    return localStorage.getItem(laterKey(userId));
  } catch {
    return null;
  }
}

// Shown on Home once a week has passed since the last weigh-in.
export default function CheckInBanner({ form, results, weighedAt, userId, onApply }) {
  const [hidden, setHidden] = useState(() => readLater(userId) === todayISO());
  const [open, setOpen] = useState(false);
  const due = daysSince(weighedAt) >= MIN_DAYS;
  const check = useCheckIn({ form, results, weighedAt, userId, active: due && !hidden, onApply });
  const { unit, last, lastShown, calc } = check;

  if (hidden || !check.history || (!due && !check.applied)) return null;

  const handleLater = () => {
    try {
      localStorage.setItem(laterKey(userId), todayISO());
    } catch { /* storage unavailable, so it's hidden until the next visit */ }
    setHidden(true);
  };

  if (check.applied) {
    return (
      <section className={styles.banner} aria-label="Weekly check-in">
        <p className={styles.title} role="status">✓ Checked in. Your target is {calc.updated.targetCals.toLocaleString()} kcal a day.</p>
        {check.error
          ? <p className={styles.error} role="alert">{check.error}</p>
          : <p className={styles.text}>Weigh in again in a week.</p>}
      </section>
    );
  }

  if (calc) {
    const { targetCals, proteinG, carbG, fatG } = calc.updated;
    const same = targetCals === calc.oldTarget;
    return (
      <section className={styles.banner} aria-label="Weekly check-in">
        <p className={styles.title}>
          {same
            ? `Keep your target at ${targetCals.toLocaleString()} kcal a day`
            : `New target: ${targetCals.toLocaleString()} kcal a day`}
        </p>
        {!same && <p className={styles.text}>It was {calc.oldTarget.toLocaleString()} kcal.</p>}
        <p className={styles.macros}>Protein {proteinG} g · Carbs {carbG} g · Fat {fatG} g</p>
        <p className={styles.text}>{explainCheckIn(calc)} This assumes you ate close to your target.</p>
        <div className={styles.actions}>
          <button type="button" className="btn btn-primary btn-sm" onClick={check.apply}>
            {same ? "Save check-in" : "Use this target"}
          </button>
          <button type="button" className={styles.link} onClick={check.redo}>Change weight</button>
        </div>
      </section>
    );
  }

  const stalledSince = findStall(form, results, last, check.history);
  const title = stalledSince ? `Your weight has barely changed since ${stalledSince}` : "Time for your weekly check-in";
  if (!open) {
    return (
      <section className={`${styles.banner} ${styles.short}`} aria-label="Weekly check-in">
        <p className={styles.title}>{title}</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>Check in</button>
      </section>
    );
  }

  return (
    <section className={styles.banner} aria-label="Weekly check-in">
      <p className={styles.title}>{title}</p>
      <p className={styles.text}>
        You last weighed in {last.days} days ago, at {lastShown} {unit}. Enter your weight today and we&apos;ll adjust your calories.
      </p>
      <form className={styles.actions} noValidate onSubmit={(e) => { e.preventDefault(); check.submit(); }}>
        <span className={styles.field}>
          <input
            type="number"
            autoFocus
            inputMode="decimal"
            step="any"
            aria-label={`Your weight today in ${unit}`}
            placeholder={String(lastShown)}
            value={check.weight}
            onChange={(e) => check.changeWeight(e.target.value)}
          />
          <span>{unit}</span>
        </span>
        <button type="submit" className="btn btn-primary btn-sm">Update</button>
        <button type="button" className={styles.link} onClick={handleLater}>Not today</button>
      </form>
      {check.error && <p className={styles.error} role="alert">{check.error}</p>}
    </section>
  );
}
