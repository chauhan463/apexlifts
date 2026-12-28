import { useState } from "react";
import { isSetDone } from "../utils/workoutLog";
import { formatNumber } from "../utils/strength";
import ShowMeHow from "./ShowMeHow";
import styles from "./WorkoutLog.module.css";

// The heaviest set from last time, to keep the hint to one line.
function topSet(sets) {
  return sets.reduce((top, s) => (Number(s.weight) || 0) > (Number(top.weight) || 0) ? s : top);
}

// The open exercise: one line of guidance, the sets, and everything else under Details.
export default function ExerciseSets({
  ex, unit, gender, best, records,
  onUpdate, onToggle, onUseSuggestion, onAddSet, onRemoveSet, onRemove,
}) {
  const [details, setDetails] = useState(false);
  const { lastLog, suggestion } = ex;
  const last = lastLog && topSet(lastLog.sets);
  const goingUp = suggestion && suggestion.weight > Number(last.weight);
  const canUse = suggestion && ex.sets.some((s) => !isSetDone(s) && Number(s.weight) !== suggestion.weight);

  return (
    <div className={styles.exBody}>
      {ex.custom && <ShowMeHow name={ex.name} gender={gender} />}
      {last && (
        <div className={styles.hint}>
          <p>
            Last time {last.weight ? `${formatNumber(last.weight)} ${unit} × ${last.reps}` : `${last.reps} reps`}.
            {suggestion && <strong> {goingUp ? "Try" : "Stay at"} {formatNumber(suggestion.weight)} {unit}.</strong>}
          </p>
          {canUse && (
            <button
              type="button"
              className={styles.useBtn}
              onClick={onUseSuggestion}
              aria-label={`Use ${formatNumber(suggestion.weight)} ${unit} for ${ex.name}`}
            >
              Use
            </button>
          )}
        </div>
      )}

      <div className={styles.setGrid}>
        <div className={styles.setHeadRow}>
          <span>Set</span><span>Reps</span><span>Weight ({unit})</span><span>Done</span>
        </div>
        {ex.sets.map((s, setIdx) => (
          <div className={`${styles.setRow}${isSetDone(s) ? ` ${styles.setDone}` : ""}`} key={setIdx}>
            <span className={styles.setNum}>{setIdx + 1}</span>
            <input
              type="number" inputMode="numeric" min="0"
              aria-label={`${ex.name} set ${setIdx + 1} reps`}
              value={s.reps}
              onChange={(e) => onUpdate(setIdx, "reps", e.target.value)}
            />
            <input
              type="number" inputMode="decimal" min="0" step="0.5"
              aria-label={`${ex.name} set ${setIdx + 1} weight`}
              value={s.weight}
              placeholder="–"
              onChange={(e) => onUpdate(setIdx, "weight", e.target.value)}
            />
            <button
              type="button"
              className={styles.tick}
              aria-pressed={isSetDone(s)}
              aria-label={`${ex.name} set ${setIdx + 1} done`}
              disabled={!(Number(s.reps) > 0)}
              onClick={() => onToggle(setIdx)}
            >
              ✓
            </button>
          </div>
        ))}
      </div>

      <div className={styles.setActions}>
        <button type="button" className={styles.setBtn} onClick={onAddSet}>+ Add set</button>
        <button type="button" className={styles.setBtn} aria-expanded={details} onClick={() => setDetails(!details)}>
          {details ? "Hide details" : ex.custom ? "Details" : "Details and demo"}
        </button>
      </div>

      {details && (
        <div className={styles.details}>
          {!ex.custom && <ShowMeHow name={ex.name} gender={gender} />}
          <dl>
            {!ex.custom && <div><dt>Target</dt><dd>{ex.target}</dd></div>}
            {lastLog && (
              <div>
                <dt>Last time, {lastLog.date}</dt>
                <dd>{lastLog.sets.map((s) => `${s.weight ? `${formatNumber(s.weight)} × ` : ""}${s.reps}${s.rpe ? ` (RPE ${s.rpe})` : ""}`).join(", ")}</dd>
              </div>
            )}
            {best?.weight > 0 && <div><dt>Best set</dt><dd>{formatNumber(best.weight)} {unit} × {best.weightReps}</dd></div>}
            {best?.oneRM > 0 && (
              <div><dt>Estimated 1RM (the most you could lift once)</dt><dd>{formatNumber(best.oneRM)} {unit}</dd></div>
            )}
          </dl>
          {suggestion && <p>{suggestion.reason}</p>}
          {records.map((line) => <p key={line}><strong>New record.</strong> {line}</p>)}
          <div className={styles.setActions}>
            {ex.sets.length > 1 && <button type="button" className={styles.setBtn} onClick={onRemoveSet}>− Remove last set</button>}
            {ex.custom && <button type="button" className={styles.setBtn} onClick={onRemove}>Remove exercise</button>}
          </div>
        </div>
      )}
    </div>
  );
}
