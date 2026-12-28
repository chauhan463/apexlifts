import { Figure } from "./MuscleMap";
import styles from "./Intro.module.css";

// Example shading, matching a typical upper-body day.
const EXAMPLE = { chest: 3, shoulders: 2, triceps: 1, back: 3, biceps: 1 };

export default function Intro({ onStart, onTryDemo, savedSession, onContinue, onStartFresh }) {
  return (
    <div className={styles.wrap}>
      <h1 className={styles.h1}>
        <span className={styles.line1}>Stop guessing.</span>
        <span className={styles.accent}>Start progressing.</span>
      </h1>

      <p className={styles.body}>
        Get a training plan and calorie target that fit you, then log each set and see which muscles you&apos;ve worked.
      </p>

      <div className={styles.actions}>
        <button type="button" className={`btn btn-primary ${styles.cta}`} onClick={savedSession ? onContinue : onStart}>
          {savedSession ? "Continue my plan" : "Make my plan"}
        </button>
        <p className={styles.trust}>Free. No account needed.</p>
        <div className={styles.links}>
          {savedSession && <button type="button" onClick={onStartFresh}>Start over</button>}
          <button type="button" onClick={onTryDemo}>See a demo</button>
        </div>
      </div>

      <div className={styles.figures} role="img" aria-label="Example body map with the chest, back, shoulders and arms highlighted">
        <Figure side="front" tiers={EXAMPLE} />
        <Figure side="back" tiers={EXAMPLE} />
      </div>
    </div>
  );
}
