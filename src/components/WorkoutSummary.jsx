import { formatNumber } from "../utils/strength";
import styles from "./WorkoutSummary.module.css";

// Shown after "Done for today", once the workout is saved.
export default function WorkoutSummary({ sessionName, doneSets, totalSets, exerciseCount, volume, lastVolume, records, unit, onContinue, onDone }) {
  const change = lastVolume > 0 && volume > 0 ? volume - lastVolume : null;

  return (
    <div className={styles.wrap}>
      <div>
        <div className={styles.eyebrow}>{sessionName}</div>
        <h1 className={styles.title} tabIndex={-1} ref={(el) => el?.focus()}>Workout saved</h1>
      </div>

      <div className="card">
        <dl className={styles.stats}>
          <div><dt>Sets done</dt><dd>{doneSets}<small> of {totalSets}</small></dd></div>
          <div><dt>Exercises</dt><dd>{exerciseCount}</dd></div>
          <div><dt>Total lifted</dt><dd>{formatNumber(Math.round(volume))}<small> {unit}</small></dd></div>
        </dl>
        {change !== null && (
          <p className={styles.note}>
            {Math.round(change) === 0
              ? "The same total as your last "
              : `${formatNumber(Math.abs(Math.round(change)))} ${unit} ${change > 0 ? "more" : "less"} than your last `}
            {sessionName} session.
          </p>
        )}
      </div>

      <div className="card">
        <div className="section-label">New records</div>
        {records.length === 0 ? (
          <p className={styles.note}>No new records this time.</p>
        ) : (
          <ul className={styles.records}>
            {records.map((r) => (
              <li key={r.name}>
                <strong>{r.name}</strong>
                {r.lines.map((line) => <span key={line}>{line}</span>)}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <button type="button" className={`btn btn-primary ${styles.full}`} onClick={onDone}>Back to dashboard</button>
        <button type="button" className={`btn btn-ghost ${styles.full}`} onClick={onContinue}>Keep logging</button>
      </div>
    </div>
  );
}
