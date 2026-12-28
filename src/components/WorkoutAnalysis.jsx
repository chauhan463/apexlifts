import { useState } from "react";
import { analyseWorkouts } from "../utils/analysis";
import { MUSCLE_LABELS, SHADE_STEPS, tierForSets } from "../utils/muscleMap";
import { formatNumber } from "../utils/strength";
import { Figure } from "./MuscleMap";
import styles from "./WorkoutAnalysis.module.css";

const RANGES = [7, 30, 90];
const WEEKLY_GOAL = SHADE_STEPS.week[1];
const LIFTS_SHOWN = 5;

const plural = (n, word) => `${formatNumber(n)} ${n === 1 ? word : `${word}s`}`;
const shortDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function Stat({ label, value, unit, before }) {
  const diff = before === undefined ? null : Math.round(value - before);
  return (
    <div>
      <dt>{label}</dt>
      <dd>{formatNumber(Math.round(value))}{unit && <small> {unit}</small>}</dd>
      {diff !== null && (
        <dd className={styles.change}>
          {diff === 0 ? "Same as before" : `${diff > 0 ? "↑" : "↓"} ${formatNumber(Math.abs(diff))} ${diff > 0 ? "more" : "less"}`}
        </dd>
      )}
    </div>
  );
}

// Sets per day (or week). Touch or hover anywhere on the chart to read a bar.
function SetsChart({ bars, size }) {
  const [picked, setPicked] = useState(null);
  const max = Math.max(1, ...bars.map((bar) => bar.sets));
  const bar = bars[picked];
  const label = (b) => (size === 1 || b.from === b.to ? shortDate(b.from) : `${shortDate(b.from)} to ${shortDate(b.to)}`);
  const pick = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    setPicked(Math.max(0, Math.min(bars.length - 1, Math.floor(((e.clientX - box.left) / box.width) * bars.length))));
  };

  return (
    <div>
      <h3 className={styles.heading}>Sets per {size === 1 ? "day" : "week"}</h3>
      <p className={styles.readout} aria-hidden="true">
        {bar
          ? <><strong>{plural(bar.sets, "set")}</strong> · {label(bar)}{size === 1 && bar.names[0] ? ` · ${bar.names[0]}` : ""}</>
          : "Touch a bar for details"}
      </p>
      <div className={styles.plot} aria-hidden="true">
        <span className={styles.max}>{max}</span>
        <div className={styles.bars} onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => e.pointerType === "mouse" && setPicked(null)}>
          {bars.map((b, i) => (
            <span key={b.to} className={`${styles.slot}${i === picked ? ` ${styles.picked}` : ""}`}>
              {b.sets > 0 && <i style={{ height: `${(b.sets / max) * 100}%` }} />}
            </span>
          ))}
        </div>
      </div>
      <div className={styles.axis} aria-hidden="true"><span>{shortDate(bars[0].from)}</span><span>Today</span></div>
      <table className={styles.srOnly}>
        <caption>Sets per {size === 1 ? "day" : "week"}, days without training left out</caption>
        <tbody>
          {bars.filter((b) => b.sets > 0).map((b) => <tr key={b.to}><th scope="row">{label(b)}</th><td>{plural(b.sets, "set")}</td></tr>)}
        </tbody>
      </table>
    </div>
  );
}

function Muscles({ muscles }) {
  const [open, setOpen] = useState(null);
  const tiers = Object.fromEntries(muscles.map((m) => [m.muscle, tierForSets(m.perWeek, SHADE_STEPS.week)]));
  const max = Math.max(WEEKLY_GOAL * 1.25, ...muscles.map((m) => m.perWeek));
  const missed = muscles.filter((m) => m.sets === 0);
  const low = muscles.filter((m) => m.sets > 0 && m.perWeek < SHADE_STEPS.week[0]);
  const list = (items) => items.map((m) => MUSCLE_LABELS[m.muscle]).join(", ");

  return (
    <div className={`card ${styles.card}`}>
      <div className="section-label">Muscles</div>
      <div className={styles.figures} aria-hidden="true">
        <Figure side="front" tiers={tiers} />
        <Figure side="back" tiers={tiers} />
      </div>
      {missed.length > 0 && <p className={styles.note}><strong>Not trained:</strong> {list(missed)}</p>}
      {low.length > 0 && <p className={styles.note}><strong>Under {SHADE_STEPS.week[0]} sets a week:</strong> {list(low)}</p>}

      <h3 className={styles.heading}>Average sets per week</h3>
      <p className={styles.note}>The line marks {WEEKLY_GOAL}, a common goal for growth. Tap a muscle to see what trained it.</p>
      <ul className={styles.muscles}>
        {muscles.map(({ muscle, perWeek, exercises }) => {
          const expanded = open === muscle;
          return (
            <li key={muscle}>
              <button type="button" aria-expanded={expanded} disabled={!exercises.length} onClick={() => setOpen(expanded ? null : muscle)}>
                <span className={styles.name}>{MUSCLE_LABELS[muscle]}</span>
                <span className={styles.track} aria-hidden="true">
                  <i style={{ width: `${(perWeek / max) * 100}%` }} />
                  <b style={{ left: `${(WEEKLY_GOAL / max) * 100}%` }} />
                </span>
                <span className={styles.value}>{formatNumber(perWeek)}</span>
              </button>
              {expanded && (
                <ul className={styles.sources}>
                  {exercises.map((ex) => <li key={ex.name}><span>{ex.name}</span><span>{plural(ex.sets, "set")}</span></li>)}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <p className={styles.note}>Muscles that only assist a lift count as half a set.</p>
    </div>
  );
}

function Strength({ lifts, unit }) {
  const [showAll, setShowAll] = useState(false);
  if (!lifts.length) return null;
  const best = (b, weighted) => (weighted ? `${formatNumber(b.weight)} ${unit}` : b.weight ? `${formatNumber(b.weight)} ${unit}` : `${b.reps} reps`);

  return (
    <div className={`card ${styles.card}`}>
      <div className="section-label">Strength</div>
      <p className={styles.note}>Your heaviest set the first and last time you did each lift.</p>
      <ul className={styles.lifts}>
        {(showAll ? lifts : lifts.slice(0, LIFTS_SHOWN)).map(({ name, days, from, to, weighted, change }) => (
          <li key={name}>
            <span>
              <strong>{name}</strong>
              <span>{best(from, weighted)} → {best(to, weighted)} · {days} workouts</span>
            </span>
            <span className={change > 0 ? styles.up : styles.flat}>
              {change === 0 ? "No change" : `${change > 0 ? "↑" : "↓"} ${formatNumber(Math.abs(change))} ${weighted ? unit : "reps"}`}
            </span>
          </li>
        ))}
      </ul>
      {lifts.length > LIFTS_SHOWN && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show fewer" : `Show all ${lifts.length}`}
        </button>
      )}
    </div>
  );
}

// Workouts, muscles and strength over the last 7, 30 or 90 days.
export default function WorkoutAnalysis({ logs, iso, unit }) {
  const [days, setDays] = useState(30);
  const data = analyseWorkouts(logs, iso, days);

  return (
    <section className={styles.wrap} aria-label="Workout analysis">
      <div className={styles.switch} role="group" aria-label="Period">
        {RANGES.map((n) => (
          <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}>{n} days</button>
        ))}
      </div>

      {data.workouts === 0 ? (
        <div className={`card ${styles.card}`}><p className={styles.note}>No workouts in the last {days} days.</p></div>
      ) : (
        <div className={styles.grid}>
          <div className={styles.col}>
            <div className={`card ${styles.card}`}>
              <div className="section-label">Last {days} days</div>
              <dl className={styles.stats}>
                <Stat label="Workouts" value={data.workouts} before={data.previous?.workouts} />
                <Stat label="Sets" value={data.sets} before={data.previous?.sets} />
                <Stat label="Total lifted" value={data.volume} unit={unit} before={data.previous?.volume} />
              </dl>
              <p className={styles.note}>
                About {plural(Math.round(data.perWeek * 10) / 10, "workout")} a week.
                {data.previous && ` Arrows compare with the ${days} days before.`}
              </p>
              <SetsChart key={days} bars={data.bars} size={data.barSize} />
            </div>
            <Strength key={days} lifts={data.strength} unit={unit} />
          </div>
          <div className={styles.col}>
            <Muscles key={days} muscles={data.muscles} />
          </div>
        </div>
      )}
    </section>
  );
}
