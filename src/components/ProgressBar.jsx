import styles from "./ProgressBar.module.css";

export default function ProgressBar({ value, step, stepNames, onSelectStep }) {
  const showSteps = stepNames && step >= 1 && step <= 3;

  return (
    <div className={styles.wrap}>
      {showSteps && (
        <div className={styles.steps}>
          {Object.entries(stepNames).map(([num, name]) => {
            const n = Number(num);
            const state = n < step ? "done" : n === step ? "active" : "upcoming";
            const clickable = state === "done" && typeof onSelectStep === "function";
            return (
              <button
                key={num}
                type="button"
                className={`${styles.step} ${styles[state]} ${clickable ? styles.clickable : ""}`}
                onClick={() => clickable && onSelectStep(n)}
                disabled={!clickable && state !== "active"}
                aria-current={state === "active" ? "step" : undefined}
              >
                <span className={styles.stepDot}>{state === "done" ? "✓" : n}</span>
                <span className={styles.stepName}>{name}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className={styles.track}>
        <div className={styles.fill} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
