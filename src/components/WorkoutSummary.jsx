import { formatNumber } from "../utils/strength";
import MuscleMap from "./MuscleMap";
import ShareWorkout from "./ShareWorkout";
import styles from "./WorkoutSummary.module.css";

// Shown after "Done for today", once the workout is saved.
export default function WorkoutSummary({ sessionName, doneSets, totalSets, exerciseCount, volume, lastVolume, records, unit, dateLabel, map, onContinue, onDone }) {
  // Only worth pointing out when it's more. A short session is still a session.
  const extra = lastVolume > 0 ? Math.round(volume - lastVolume) : 0;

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
        {extra > 0 && (
          <p className={styles.note}>That's {formatNumber(extra)} {unit} more than your last {sessionName} session.</p>
        )}
      </div>

      {records.length > 0 && (
        <div className="card">
          <div className="section-label">New records</div>
          <ul className={styles.records}>
            {records.map((r) => (
              <li key={r.name}>
                <strong>{r.name}</strong>
                {r.lines.map((line) => <span key={line}>{line}</span>)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <button type="button" className={`btn btn-primary ${styles.full}`} onClick={onDone}>Back to dashboard</button>
        <button type="button" className={`btn btn-ghost ${styles.full}`} onClick={onContinue}>Keep logging</button>
      </div>

      <div className="card">
        <ShareWorkout sessionName={sessionName} dateLabel={dateLabel} exercises={map.today} logs={map.logs} iso={map.iso} unit={unit} />
      </div>

      <div className="card">
        <div className="section-label">Body map</div>
        <MuscleMap {...map} />
      </div>
    </div>
  );
}
