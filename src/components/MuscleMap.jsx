import { getMuscleHitCounts, tierForCount, MUSCLE_LABELS } from "../utils/muscleMap";
import { FRONT_REGIONS, BACK_REGIONS } from "../utils/anatomyRegions";
import frontImage from "../assets/anatomy/front.webp";
import backImage from "../assets/anatomy/back.webp";
import styles from "./MuscleMap.module.css";

const TIER_CLASS = ["t0", "t1", "t2", "t3"];

// One figure: the picture, with the trained muscles tinted on top of it.
function Figure({ image, regions, label, counts }) {
  const hit = regions.filter(({ muscle }) => counts[muscle] > 0);
  return (
    <div className={styles.figCol}>
      <svg className={styles.fig} viewBox="0 0 800 1400" aria-hidden="true">
        <image href={image} width="800" height="1400" />
        {hit.map(({ muscle, cloth, d }) => (
          <path
            key={d}
            d={d}
            className={`${cloth ? styles.cloth : styles.skin} ${styles[`on${tierForCount(counts[muscle])}`]}`}
          />
        ))}
      </svg>
      <span className={styles.figLabel}>{label}</span>
    </div>
  );
}

// Shows which muscle groups a set of exercise names trains, as a front/back
// anatomy figure — stronger colour = hit by more exercises in the list.
export default function MuscleMap({ exerciseNames }) {
  const counts = getMuscleHitCounts(exerciseNames);
  const hitMuscles = Object.entries(counts)
    .filter(([, c]) => c > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([m]) => m);

  const summary = hitMuscles.length
    ? `Muscles trained: ${hitMuscles.map((m) => MUSCLE_LABELS[m]).join(", ")}`
    : "No muscles trained yet";

  return (
    <div className={styles.wrap}>
      <div className={styles.figures} role="img" aria-label={summary}>
        <Figure image={frontImage} regions={FRONT_REGIONS} label="Front" counts={counts} />
        <Figure image={backImage}  regions={BACK_REGIONS}  label="Back"  counts={counts} />
      </div>

      <div className={styles.legend}>
        <span className={styles.legendItem}><i className={`${styles.dot} ${styles.t1}`} /> Light</span>
        <span className={styles.legendItem}><i className={`${styles.dot} ${styles.t2}`} /> Hit</span>
        <span className={styles.legendItem}><i className={`${styles.dot} ${styles.t3}`} /> Primary</span>
      </div>

      {hitMuscles.length > 0 && (
        <div className={styles.chips}>
          {hitMuscles.map((m) => (
            <span key={m} className={`${styles.chip} ${styles[TIER_CLASS[tierForCount(counts[m])]]}`}>
              {MUSCLE_LABELS[m]}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
