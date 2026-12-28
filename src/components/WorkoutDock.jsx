import { createPortal } from "react-dom";
import RestTimer from "./RestTimer";
import styles from "./WorkoutDock.module.css";

// Bar fixed above the tab bar: rest timer while resting, then progress and Finish.
export default function WorkoutDock({ doneSets, totalSets, rest, onRestClose, onFinish, saving }) {
  // Rendered on the body because the page's entry animation breaks fixed positioning.
  return createPortal(
    <div className={styles.dock}>
      {rest && <RestTimer key={rest.id} seconds={rest.seconds} onClose={onRestClose} />}
      <div className={styles.row}>
        <div className={styles.progress}>
          <span>{doneSets} of {totalSets} sets</span>
          <div className={styles.track}>
            <div className={styles.fill} style={{ width: `${(doneSets / Math.max(1, totalSets)) * 100}%` }} />
          </div>
        </div>
        {doneSets > 0 && (
          <button type="button" className={styles.finish} onClick={onFinish} disabled={saving}>
            {saving ? "Saving…" : "Finish"}
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
