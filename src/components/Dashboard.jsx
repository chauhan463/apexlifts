import { useState, useEffect } from "react";
import { getTodayLabel, loadPlan, getTodaysSession, findNextSession, parseExercise } from "../utils/trainingPlan";
import { loadWorkoutLogs, findLogForDate, todayISO } from "../utils/workoutLog";
import { loadCheckins } from "../utils/checkins";
import { getAllRecords, formatNumber } from "../utils/strength";
import MuscleMap from "./MuscleMap";
import styles from "./Dashboard.module.css";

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
        <span className={styles.sparkLabel}>Weight Trend ({points.length} wks)</span>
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
    <div className={`card ${styles.cardFull}`}>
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
      {records.length > RECORDS_SHOWN && (
        <button type="button" className={`btn btn-ghost btn-sm ${styles.ctaFull}`} onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show fewer" : `Show all ${records.length}`}
        </button>
      )}
    </div>
  );
}

export default function Dashboard({
  profile,
  userId,
  isDemo,
  isGuest,
  demoNutrition,
  onViewBlueprint,
  onEditStats,
  onStartOver,
  onLogWorkout,
  onSaveAccount,
  onExitDemo,
}) {
  const { form, results } = profile;

  const todayLabel = getTodayLabel();
  const todayDate = new Date().toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long",
  });

  const [loading, setLoading]         = useState(true);
  const [plan, setPlan]               = useState(null);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [checkins, setCheckins]       = useState([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      loadPlan(userId, form.goal),
      loadWorkoutLogs(userId, form.weightUnit),
      loadCheckins(userId),
    ]).then(([p, logs, chks]) => {
      if (cancelled) return;
      setPlan(p);
      setWorkoutLogs(logs);
      setCheckins(chks);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [userId, form.goal, form.weightUnit]);

  if (loading) {
    return (
      <div className={styles.wrap}>
        <p className={styles.loadingNote}>Loading your dashboard…</p>
      </div>
    );
  }

  const isTrainingDay = !!plan?.selectedDays.includes(todayLabel);
  const todaysSession = isTrainingDay ? getTodaysSession(plan, todayLabel) : null;
  const nextSession   = !isTrainingDay ? findNextSession(plan, todayLabel) : null;
  const todaysLog     = findLogForDate(workoutLogs, todayISO());
  const lastWorkout   = workoutLogs[0] || null;
  const lastCheckin   = checkins[0] || null;

  const macroRows = [
    { label: "Calories", unit: "kcal", target: results.targetCals, consumed: demoNutrition?.calories ?? 0, color: "orange" },
    { label: "Protein",  unit: "g",    target: results.proteinG,   consumed: demoNutrition?.proteinG ?? 0, color: "green" },
    { label: "Carbs",    unit: "g",    target: results.carbG,      consumed: demoNutrition?.carbG ?? 0,    color: "blue" },
    { label: "Fat",      unit: "g",    target: results.fatG,       consumed: demoNutrition?.fatG ?? 0,     color: "gold" },
  ];

  return (
    <div className={styles.wrap}>
      {isDemo && (
        <div className={styles.demoBanner}>
          <div className={styles.demoText}>
            <strong>Live Demo Mode</strong>
            <span>Exploring 6 weeks of pre-loaded workouts, check-ins &amp; macro data.</span>
          </div>
          <div className={styles.demoBtns}>
            <button type="button" className={`btn btn-primary btn-sm ${styles.bannerBtn}`} onClick={onSaveAccount}>
              Save My Own Plan →
            </button>
            <button type="button" className={`btn btn-ghost btn-sm ${styles.bannerBtn}`} onClick={onExitDemo}>
              Exit Demo
            </button>
          </div>
        </div>
      )}

      {!isDemo && isGuest && (
        <div className={styles.guestBanner}>
          <div className={styles.demoText}>
            <strong>Plan saved on this device</strong>
            <span>Create a free account to sync progress across devices.</span>
          </div>
          <button type="button" className={`btn btn-primary btn-sm ${styles.bannerBtn}`} onClick={onSaveAccount}>
            Save Plan &amp; Track Progress →
          </button>
        </div>
      )}

      <div className={styles.greetHead}>
        <div className={styles.eyebrow}>{todayDate} · {form.goal}</div>
        <h1 className={styles.greet}>
          {form.name ? <>Hey {form.name} 👋</> : <>Welcome back 👋</>}
        </h1>
      </div>

      <div className={styles.grid}>
        {/* ── Left Column: Today's Action ── */}
        <div className={styles.col}>
          <div className={`card ${styles.cardFull} ${styles.heroCard}`}>
            <div className={styles.cardHeadRow}>
              <div className="section-label" style={{ marginBottom: 0 }}>Today&apos;s workout</div>
              {todaysLog && <span className={styles.loggedBadge}>✓ Logged</span>}
            </div>

            {!plan && (
              <div className={styles.empty}>
                <p>You haven&apos;t built a training split yet.</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onViewBlueprint("Training")}>
                  Build your split →
                </button>
              </div>
            )}

            {plan && isTrainingDay && todaysSession && (
              <>
                <div className={styles.sessionName}>{todaysSession.session.name}</div>
                <ul className={styles.exList}>
                  {todaysSession.session.exercises.map((ex) => (
                    <li key={ex}>{ex}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={`btn ${todaysLog ? "btn-ghost" : "btn-primary"} btn-sm ${styles.ctaFull}`}
                  onClick={onLogWorkout}
                >
                  {todaysLog ? "Edit today's log →" : "Log this workout →"}
                </button>
              </>
            )}

            {plan && !isTrainingDay && (
              <div className={styles.rest}>
                <div className={styles.restLabel}>😴 Rest day</div>
                {nextSession && (
                  <p className={styles.restNext}>
                    Next up: <strong>{nextSession.day}</strong> — {nextSession.session.name}
                  </p>
                )}
              </div>
            )}
          </div>

          {(plan || workoutLogs.length > 0) && (
            <div className={`card ${styles.cardFull}`}>
              <div className="section-label">Body map</div>
              <MuscleMap
                today={todaysLog?.exercises}
                logs={workoutLogs}
                iso={todayISO()}
                planned={todaysSession?.session.exercises.map(parseExercise)}
                initialView="week"
              />
            </div>
          )}
        </div>

        {/* ── Right Column: Targets & Retention Trends ── */}
        <div className={styles.col}>
          <div className={`card ${styles.cardFull}`}>
            <div className={styles.cardHeadRow}>
              <div className="section-label" style={{ marginBottom: 0, flex: 1 }}>Daily macro targets</div>
              {demoNutrition && (
                <span className={styles.adherencePill}>{demoNutrition.adherencePct}% adherence</span>
              )}
            </div>

            <div className={styles.macroList}>
              {macroRows.map((m) => {
                const pct = Math.min(100, Math.round((m.consumed / Math.max(1, m.target)) * 100));
                return (
                  <div className={styles.macroRow} key={m.label}>
                    <div className={styles.macroMeta}>
                      <span className={styles.macroName}>{m.label}</span>
                      <span className={styles.macroVals}>
                        {demoNutrition ? (
                          <><strong>{m.consumed.toLocaleString()}</strong> / {m.target.toLocaleString()} {m.unit}</>
                        ) : (
                          <><strong>{m.target.toLocaleString()}</strong> {m.unit}</>
                        )}
                      </span>
                    </div>
                    <div className={styles.barTrack}>
                      <div className={`${styles.barFill} ${styles[m.color]}`} style={{ width: `${demoNutrition ? pct : 0}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`card ${styles.cardFull}`}>
            <div className="section-label">Recent progress</div>

            <div className={styles.miniStats}>
              <div className={styles.miniStat}>
                <span className={styles.miniNum}>{workoutLogs.length}</span>
                <span className={styles.miniLbl}>Workouts logged</span>
              </div>
              <div className={styles.miniStat}>
                <span className={styles.miniNum}>{checkins.length}</span>
                <span className={styles.miniLbl}>Check-ins</span>
              </div>
              <div className={styles.miniStat}>
                <span className={styles.miniNum}>
                  {lastCheckin?.bodyFatPct ? `${lastCheckin.bodyFatPct}%` : form.bodyFat ? `${form.bodyFat}%` : "—"}
                </span>
                <span className={styles.miniLbl}>Est. Body Fat</span>
              </div>
            </div>

            <WeightSparkline checkins={checkins} />

            <div className={styles.progressStack}>
              {lastWorkout ? (
                <div className={styles.progressRow}>
                  <span>Last workout · {lastWorkout.day}, {lastWorkout.dateLabel}</span>
                  <span className={styles.muted}>{lastWorkout.sessionName}</span>
                </div>
              ) : (
                <p className={styles.emptyNote}>No workouts logged yet.</p>
              )}

              {lastCheckin ? (
                <div className={styles.progressRow}>
                  <span>Last check-in · {lastCheckin.date}</span>
                  <span className={
                    lastCheckin.tdeeDiff < -30 ? styles.amber :
                    lastCheckin.tdeeDiff > 30  ? styles.green :
                    styles.muted
                  }>
                    Real TDEE {lastCheckin.realTDEE.toLocaleString()} kcal (
                    {lastCheckin.tdeeDiff === 0 ? "±0" : `${lastCheckin.tdeeDiff > 0 ? "+" : "−"}${Math.abs(lastCheckin.tdeeDiff)}`} kcal vs formula)
                  </span>
                </div>
              ) : (
                <p className={styles.emptyNote}>
                  No check-ins yet — log your weight weekly to track real TDEE drift.
                </p>
              )}
            </div>
          </div>

          <Records logs={workoutLogs} unit={form.weightUnit} />
        </div>
      </div>

      <div className={styles.footerRow}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onViewBlueprint()}>
          View Blueprint →
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onEditStats}>
          Edit Stats
        </button>
        <button type="button" className={`btn btn-ghost btn-sm ${styles.resetBtn}`} onClick={onStartOver}>
          Reset Plan
        </button>
      </div>
    </div>
  );
}
