import { useState, useEffect } from "react";
import { loadPlan, getTodaysSession, parseExercise } from "../utils/trainingPlan";
import { loadWorkoutLogs, findLogForDate, todayISO } from "../utils/workoutLog";
import { loadCheckins } from "../utils/checkins";
import { getAllRecords, formatNumber } from "../utils/strength";
import { countDoneSets } from "../utils/muscleMap";
import LoadError from "./LoadError";
import MuscleMap from "./MuscleMap";
import styles from "./Progress.module.css";

function WeightSparkline({ checkins }) {
  if (!checkins || checkins.length < 2) return null;
  const points = [...checkins].reverse(); // oldest -> newest
  const values = points.map((c) => c.weightVal);
  const min = Math.min(...values) - 0.3;
  const max = Math.max(...values) + 0.3;
  const span = Math.max(0.5, max - min);
  const W = 280;
  const H = 68;
  const padX = 8;
  const padY = 8;

  const coords = points.map((p, i) => {
    const x = padX + (i / (points.length - 1)) * (W - padX * 2);
    const y = padY + (1 - (p.weightVal - min) / span) * (H - padY * 2);
    return { x, y, val: p.weightVal, date: p.date };
  });

  const line = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const area = `${line} L${coords.at(-1).x.toFixed(1)},${H} L${coords[0].x.toFixed(1)},${H} Z`;
  const delta = points.at(-1).weightVal - points[0].weightVal;

  return (
    <div className={styles.sparkWrap}>
      <div className={styles.sparkHead}>
        <span className={styles.sparkLabel}>Last {points.length} check-ins</span>
        <span className={styles.sparkDelta}>
          {delta > 0 ? "+" : ""}{delta.toFixed(1)} {points[0].unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.sparkSvg} role="img" aria-label="Weight trend chart">
        <defs>
          <linearGradient id="wtGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff5c00" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ff5c00" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#wtGrad)" className={styles.sparkArea} />
        <path d={line} pathLength="1" fill="none" stroke="#ff5c00" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={styles.sparkLine} />
        {coords.map((c, i) => (
          <circle
            key={i}
            cx={c.x}
            cy={c.y}
            r={i === coords.length - 1 ? 4 : 2.5}
            fill={i === coords.length - 1 ? "#ff5c00" : "#f2f0ec"}
            className={i === coords.length - 1 ? styles.sparkDotLast : styles.sparkDot}
          />
        ))}
      </svg>
    </div>
  );
}

const RECORDS_SHOWN = 5;

function Records({ logs, unit }) {
  const [showAll, setShowAll] = useState(false);
  const records = getAllRecords(logs);
  if (!records.length) return null;
  const shown = showAll ? records : records.slice(0, RECORDS_SHOWN);

  return (
    <div className={`card ${styles.card}`}>
      <div className="section-label">Personal records</div>
      <table className={styles.records}>
        <thead>
          <tr><th scope="col">Exercise</th><th scope="col">Best set</th><th scope="col">Est. 1RM</th></tr>
        </thead>
        <tbody>
          {shown.map(({ name, best }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{best.weight ? `${formatNumber(best.weight)} ${unit} × ${best.weightReps}` : `${best.reps} reps`}</td>
              <td>{best.oneRM ? `${formatNumber(best.oneRM)} ${unit}` : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.tableNote}>1RM is the most you could lift once, estimated from your best sets.</p>
      {records.length > RECORDS_SHOWN && (
        <button type="button" className={`btn btn-ghost btn-sm`} onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show fewer" : `Show all ${records.length}`}
        </button>
      )}
    </div>
  );
}

const WORKOUTS_SHOWN = 5;

function RecentWorkouts({ logs }) {
  return (
    <div className={`card ${styles.card}`}>
      <div className="section-label">Recent workouts</div>
      <ul className={styles.workouts}>
        {logs.slice(0, WORKOUTS_SHOWN).map((log) => {
          const sets = countDoneSets(log.exercises).reduce((n, ex) => n + ex.sets, 0);
          return (
            <li key={log.date}>
              <span>{log.sessionName}</span>
              <span className={styles.muted}>{log.day}, {log.dateLabel} · {sets} {sets === 1 ? "set" : "sets"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BodyWeight({ checkins, onCheckIn }) {
  const last = checkins[0];
  const diff = last?.tdeeDiff ?? 0;
  return (
    <div className={`card ${styles.card}`}>
      <div className="section-label">Body weight</div>
      <WeightSparkline checkins={checkins} />
      {last ? (
        <p className={styles.note}>
          <strong>{last.weightVal} {last.unit}</strong> on {last.date}. You burn about {last.realTDEE.toLocaleString()} kcal a day
          {diff === 0 ? ", as estimated." : `, ${Math.abs(diff)} ${diff > 0 ? "more" : "less"} than estimated.`}
        </p>
      ) : (
        <p className={styles.note}>Weigh in once a week to see your trend and fine-tune your calories.</p>
      )}
      <button type="button" className="btn btn-ghost btn-sm" onClick={onCheckIn}>Weekly check-in</button>
    </div>
  );
}

export default function Progress({ profile, userId, onLogWorkout, onCheckIn }) {
  const { goal, weightUnit } = profile.form;
  const [data, setData] = useState(null); // { plan, logs, checkins } once loaded
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadFailed(false);
    Promise.all([
      loadPlan(userId, goal),
      loadWorkoutLogs(userId, weightUnit),
      loadCheckins(userId),
    ]).then(([plan, logs, checkins]) => {
      if (!cancelled) setData({ plan, logs, checkins });
    }).catch((e) => {
      console.error(e);
      if (!cancelled) setLoadFailed(true);
    });
    return () => { cancelled = true; };
  }, [userId, goal, weightUnit, attempt]);

  if (loadFailed) {
    return (
      <div className={styles.wrap}>
        <LoadError what="your progress" onRetry={() => setAttempt((n) => n + 1)} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className={styles.wrap}>
        <p className={styles.note}>Loading your progress…</p>
      </div>
    );
  }

  const { plan, logs, checkins } = data;
  const iso = todayISO();

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Progress</h1>

      <div className={styles.grid}>
        <div className={styles.col}>
          {logs.length === 0 ? (
            <div className={`card ${styles.card}`}>
              <p className={styles.note}>Finish your first workout to see the muscles you&apos;ve trained and your records here.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={onLogWorkout}>Go to workout</button>
            </div>
          ) : (
            <div className={`card ${styles.card}`}>
              <div className="section-label">Body map</div>
              <MuscleMap
                today={findLogForDate(logs, iso)?.exercises}
                logs={logs}
                iso={iso}
                planned={getTodaysSession(plan)?.session.exercises.map(parseExercise)}
                initialView="week"
              />
            </div>
          )}
        </div>

        <div className={styles.col}>
          <Records logs={logs} unit={weightUnit} />
          <BodyWeight checkins={checkins} onCheckIn={onCheckIn} />
          {logs.length > 0 && <RecentWorkouts logs={logs} />}
        </div>
      </div>
    </div>
  );
}
