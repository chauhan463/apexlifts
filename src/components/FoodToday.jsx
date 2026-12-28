import { useState } from "react";
import { formatNumber } from "../utils/strength";
import LoadError from "./LoadError";
import styles from "./FoodToday.module.css";

const BARS = [
  ["kcal", "Calories", "targetCals", "kcal"],
  ["protein", "Protein", "proteinG", "g"],
  ["carbs", "Carbs", "carbG", "g"],
  ["fat", "Fat", "fatG", "g"],
];

// Today's food against the daily targets, with delete and undo.
export default function FoodToday({ targets, entries, failed, onRetry, onDelete, onRestore }) {
  const [removed, setRemoved] = useState(null); // last deleted entry
  const [busy, setBusy]       = useState(false);
  const [error, setError]     = useState("");
  const list = entries ?? [];
  const total = (key) => Math.round(list.reduce((sum, entry) => sum + entry[key], 0));

  const run = async (action, entry, next) => {
    setBusy(true);
    setError("");
    const ok = await action();
    if (ok) setRemoved(next);
    else setError(`Couldn't ${next ? "delete" : "restore"} ${entry.name}. Try again.`);
    setBusy(false);
  };

  return (
    <div className={`card ${styles.card}`}>
      <div className="section-label">Daily targets</div>
      <dl className={styles.bars}>
        {BARS.map(([key, label, targetKey, unit]) => {
          const target = targets[targetKey];
          const eaten = total(key);
          const left = target - eaten;
          return (
            <div key={key}>
              <dt>{label}</dt>
              <dd>
                {!failed && entries && <><strong>{formatNumber(eaten)}</strong> of </>}{formatNumber(target)} {unit}
                {eaten > 0 && <span> · {left >= 0 ? `${formatNumber(left)} left` : `${formatNumber(-left)} over`}</span>}
              </dd>
              <span className={`${styles.track} ${styles[key]}`} aria-hidden="true">
                <i style={{ width: `${target > 0 ? Math.min(100, (eaten / target) * 100) : 0}%` }} />
              </span>
            </div>
          );
        })}
      </dl>

      {failed ? <LoadError what="today's food" onRetry={onRetry} /> : (
        <>
          {entries && list.length === 0 && !removed && <p className={styles.note}>Add food with Quick log to fill these in.</p>}
          {list.length > 0 && (
            <ul className={styles.list} aria-label="Food today">
              {list.map((entry) => (
                <li key={entry.id}>
                  <span>
                    <strong>{entry.name}</strong>
                    <span>{entry.amount} · {formatNumber(entry.kcal)} kcal · {formatNumber(entry.protein)} g protein</span>
                  </span>
                  <button type="button" disabled={busy} aria-label={`Delete ${entry.name}`} onClick={() => run(() => onDelete(entry.id), entry, entry)}>✕</button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <div role="status">
        {removed && (
          <p className={styles.undo}>
            <span>Deleted {removed.name}</span>
            <button type="button" disabled={busy} onClick={() => run(() => onRestore(removed), removed, null)}>Undo</button>
          </p>
        )}
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  );
}
