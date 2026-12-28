import { useState } from "react";
import {
  MUSCLES, MUSCLE_LABELS, SHADE_STEPS,
  getMuscleSets, countDoneSets, exercisesFromPastWeek, tierForSets,
} from "../utils/muscleMap";
import { FRONT_REGIONS, BACK_REGIONS } from "../utils/anatomyRegions";
import frontImage from "../assets/anatomy/front.webp";
import backImage from "../assets/anatomy/back.webp";
import styles from "./MuscleMap.module.css";

const SIDES = {
  front: { image: frontImage, regions: FRONT_REGIONS },
  back:  { image: backImage,  regions: BACK_REGIONS },
};

const setsLabel = (n) => `${n} ${n === 1 ? "set" : "sets"}`;

// One figure: the picture, with the trained muscles tinted on top of it.
export function Figure({ side, label, tiers }) {
  const { image, regions } = SIDES[side];
  const hit = regions.filter(({ muscle }) => tiers[muscle] > 0);
  return (
    <div className={styles.figCol}>
      <svg className={styles.fig} viewBox="0 0 800 1400" aria-hidden="true">
        <image href={image} width="800" height="1400" />
        {hit.map(({ muscle, cloth, d }) => (
          <path
            key={d}
            d={d}
            className={`${cloth ? styles.cloth : styles.skin} ${styles[`on${tiers[muscle]}`]}`}
          />
        ))}
      </svg>
      {label && <span className={styles.figLabel}>{label}</span>}
    </div>
  );
}

// Front/back figure shaded by completed sets, with a Today / Last 7 days switch.
//   today:   today's exercises [{ name, sets: [...] }]; only done sets count
//   logs:    saved workout logs, for the 7-day view
//   iso:     today's date, YYYY-MM-DD
//   planned: optional [{ name, sets: number }], shown until a set is done today
export default function MuscleMap({ today, logs, iso, planned = [], initialView = "day" }) {
  const [view, setView] = useState(initialView);
  const isWeek = view === "week";

  const doneToday = countDoneSets(today).filter((ex) => ex.sets > 0);
  const hasPlan = doneToday.length === 0 && planned.length > 0;
  const showPlan = !isWeek && hasPlan;

  const totals = getMuscleSets(
    isWeek ? [...countDoneSets(exercisesFromPastWeek(logs, iso)), ...doneToday]
      : showPlan ? planned
      : doneToday
  );
  const steps = SHADE_STEPS[isWeek ? "week" : "day"];
  const tiers = Object.fromEntries(MUSCLES.map((m) => [m, tierForSets(totals[m], steps)]));
  const hit = MUSCLES.filter((m) => totals[m] > 0).sort((a, b) => totals[b] - totals[a]);
  const missed = MUSCLES.filter((m) => totals[m] === 0);

  const verb = showPlan ? "Muscles in today's plan" : isWeek ? "Muscles trained in the last 7 days" : "Muscles trained today";
  const summary = `${verb}: ${hit.map((m) => MUSCLE_LABELS[m]).join(", ") || "none yet"}`;

  return (
    <div className={styles.wrap}>
      <div className={styles.switch} role="group" aria-label="Body map period">
        <button type="button" aria-pressed={!isWeek} onClick={() => setView("day")}>
          {hasPlan ? "Today's plan" : "Today"}
        </button>
        <button type="button" aria-pressed={isWeek} onClick={() => setView("week")}>
          Last 7 days
        </button>
      </div>

      <div className={styles.figures} role="img" aria-label={summary}>
        <Figure side="front" label="Front" tiers={tiers} />
        <Figure side="back"  label="Back"  tiers={tiers} />
      </div>

      {hit.length === 0 ? (
        <p className={styles.note}>
          {isWeek ? "No sets completed in the last 7 days." : "No sets completed today yet."}
        </p>
      ) : (
        <>
          <div className={styles.legend}>
            <span className={styles.legendItem}><i className={`${styles.dot} ${styles.t1}`} /> Under {steps[0]} sets</span>
            <span className={styles.legendItem}><i className={`${styles.dot} ${styles.t2}`} /> {steps[0]} to {steps[1] - 0.5}</span>
            <span className={styles.legendItem}><i className={`${styles.dot} ${styles.t3}`} /> {steps[1]} or more</span>
          </div>

          <ul className={styles.chips} aria-label={verb}>
            {hit.map((m) => (
              <li key={m} className={`${styles.chip} ${styles[`t${tiers[m]}`]}`}>
                {MUSCLE_LABELS[m]} <span className={styles.chipSets}>{setsLabel(totals[m])}</span>
              </li>
            ))}
          </ul>

          {isWeek && missed.length > 0 && (
            <p className={styles.missed}>
              <strong>Not trained:</strong> {missed.map((m) => MUSCLE_LABELS[m]).join(", ")}
            </p>
          )}
          <p className={styles.note}>Muscles that only assist a lift count as half a set.</p>
        </>
      )}
    </div>
  );
}
