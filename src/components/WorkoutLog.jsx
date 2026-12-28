import { useState, useEffect, useRef } from "react";
import { getTodayLabel, loadPlan, getTodaysSession, parseExercise } from "../utils/trainingPlan";
import {
  loadWorkoutLogs, todayISO, findLogForDate, findLastExerciseLog, saveWorkoutLog,
  isSetDone, hasSetData, toLoggedExercises, findSetAt, rowCount,
} from "../utils/workoutLog";
import MuscleMap from "./MuscleMap";
import ShowMeHow from "./ShowMeHow";
import styles from "./WorkoutLog.module.css";

export default function WorkoutLog({ profile, userId, onBack }) {
  const { form } = profile;
  const unit = form.weightUnit;
  // Fixed when the screen opens, so a session that runs past midnight stays on one day.
  const [{ todayLabel, iso, dateLabel }] = useState(() => {
    const now = new Date();
    return {
      todayLabel: getTodayLabel(now),
      iso: todayISO(now),
      dateLabel: now.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
    };
  });

  const [loading, setLoading]     = useState(true);
  const [session, setSession]     = useState(null); // { day, session: { name, exercises[] } } or null
  const [exercises, setExercises] = useState([]);
  const [newExName, setNewExName] = useState("");
  const [adding, setAdding]       = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [leaving, setLeaving]     = useState(false);
  const lastQueued = useRef(null); // JSON of the ticked sets last loaded or sent for saving
  const pending    = useRef(null); // newest unsaved entry
  const saving     = useRef(null); // promise of the save in flight

  // Load plan + prior logs once, then hydrate today's exercise/set state from them.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const plan = await loadPlan(userId, form.goal);
      const sess = getTodaysSession(plan, todayLabel);
      const logs = await loadWorkoutLogs(userId);
      const existing = findLogForDate(logs, iso);

      let initial = [];
      if (sess) {
        initial = sess.session.exercises.map((exStr) => {
          const parsed = parseExercise(exStr);
          const existingSets = existing?.exercises.find((e) => e.name === parsed.name)?.sets;
          const lastLog = findLastExerciseLog(logs, parsed.name, iso);
          const setCount = Math.max(parsed.sets, rowCount(existingSets));
          const sets = Array.from({ length: setCount }, (_, i) => (
            [findSetAt(existingSets, i)].find((s) => s && hasSetData(s))
              ?? { reps: parsed.reps, weight: findSetAt(lastLog?.sets, i)?.weight ?? "", done: false }
          ));
          return { name: parsed.name, target: `${parsed.sets}×${parsed.reps}`, lastLog, sets, custom: false };
        });

        // Carry over any ad-hoc exercises from a prior save of today's log —
        // they aren't part of the template, so they're not in `sess.session.exercises`.
        const templateNames = new Set(initial.map((e) => e.name));
        const carriedCustom = (existing?.exercises || [])
          .filter((e) => !templateNames.has(e.name))
          .map((e) => ({
            name: e.name, target: "added by you",
            lastLog: findLastExerciseLog(logs, e.name, iso),
            sets: Array.from({ length: rowCount(e.sets) }, (_, i) => (
              findSetAt(e.sets, i) ?? { reps: "", weight: "", done: false }
            )),
            custom: true,
          }));
        initial = [...initial, ...carriedCustom];
      }

      if (cancelled) return;
      lastQueued.current = JSON.stringify(toLoggedExercises(initial));
      setSession(sess);
      setExercises(initial);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [userId, form.goal]);

  // Writes one entry at a time, always finishing with the newest, so quick
  // edits can't land out of order. Resolves to false if a save failed.
  const flushSaves = () => {
    if (saving.current) return saving.current;
    if (!pending.current) return Promise.resolve(true);
    saving.current = (async () => {
      let ok = true;
      while (ok && pending.current) {
        const entry = pending.current;
        pending.current = null;
        ok = await saveWorkoutLog(userId, entry);
        if (!ok) pending.current ??= entry; // keep it for a retry
      }
      setSaveFailed(!ok);
      saving.current = null;
      return ok;
    })();
    return saving.current;
  };

  // Auto-save, but only when the ticked sets change. Opening the screen or
  // editing a set that isn't ticked stores nothing.
  useEffect(() => {
    if (lastQueued.current === null || !session) return;
    const logged = toLoggedExercises(exercises);
    const json = JSON.stringify(logged);
    if (json === lastQueued.current) return;
    lastQueued.current = json;
    pending.current = {
      date: iso,
      dateLabel,
      day: todayLabel,
      sessionName: session.session.name,
      goal: form.goal,
      exercises: logged,
      loggedAt: Date.now(),
    };
    flushSaves();
    // session/iso/dateLabel/todayLabel/form.goal are all stable for the life of this screen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercises]);

  // Let the last save land first, so the dashboard loads up-to-date data.
  const handleDone = async () => {
    setLeaving(true);
    if (await flushSaves()) onBack();
    else setLeaving(false);
  };

  const updateSet = (exIdx, setIdx, field, value) => {
    setExercises((prev) => prev.map((ex, i) => i !== exIdx ? ex : {
      ...ex,
      sets: ex.sets.map((s, j) => j !== setIdx ? s : { ...s, [field]: value }),
    }));
  };

  const addSet = (exIdx) => {
    setExercises((prev) => prev.map((ex, i) => i !== exIdx ? ex : {
      ...ex,
      sets: [...ex.sets, { reps: ex.sets.at(-1)?.reps ?? "", weight: ex.sets.at(-1)?.weight ?? "", done: false }],
    }));
  };

  const removeSet = (exIdx) => {
    setExercises((prev) => prev.map((ex, i) => (i !== exIdx || ex.sets.length <= 1) ? ex : {
      ...ex,
      sets: ex.sets.slice(0, -1),
    }));
  };

  const addExercise = () => {
    const name = newExName.trim();
    if (!name) return;
    setExercises((prev) => [...prev, {
      name, target: "added by you", lastLog: null,
      sets: [{ reps: "", weight: "", done: false }], custom: true,
    }]);
    setNewExName("");
    setAdding(false);
  };

  const removeExercise = (exIdx) => {
    setExercises((prev) => prev.filter((_, i) => i !== exIdx));
  };

  if (loading) {
    return (
      <div className={styles.wrap}>
        <p className={styles.noSession}>Loading today's session…</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className={styles.wrap}>
        <p className={styles.noSession}>No workout scheduled for today.</p>
        <button className="btn btn-ghost" onClick={onBack}>← Dashboard</button>
      </div>
    );
  }

  const totalSets = exercises.reduce((n, ex) => n + ex.sets.length, 0);
  const doneSets  = exercises.reduce((n, ex) => n + ex.sets.filter(isSetDone).length, 0);
  const trained   = exercises.filter((ex) => ex.sets.some(isSetDone)).map((ex) => ex.name);

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div className={styles.eyebrow}>{todayLabel} · {session.session.name}</div>
        <h1 className={styles.title}>Log today's workout</h1>
        <p className={styles.progress}>
          {doneSets === 0
            ? "Tap ✓ after each set. Only ticked sets are saved."
            : `${doneSets} of ${totalSets} sets done`}
        </p>
      </div>

      <div className="card">
        <div className="section-label">Muscles hit today</div>
        <MuscleMap exerciseNames={trained} />
        {trained.length === 0 && (
          <p className={styles.mapHint}>Muscles light up as you complete sets.</p>
        )}
      </div>

      {exercises.map((ex, exIdx) => (
        <div className="card" key={exIdx}>
          <div className={styles.exHead}>
            <span className={styles.exName}>{ex.name}</span>
            <div className={styles.exHeadRight}>
              <span className={styles.exTarget}>{ex.custom ? ex.target : `Target ${ex.target}`}</span>
              {ex.custom && (
                <button className={styles.removeExBtn} onClick={() => removeExercise(exIdx)} aria-label={`Remove ${ex.name}`}>
                  ✕
                </button>
              )}
            </div>
          </div>

          {ex.lastLog && (
            <p className={styles.lastTime}>
              Last time ({ex.lastLog.date}): {ex.lastLog.sets.map((s) => `${s.weight || "–"}${unit}×${s.reps || "–"}`).join(", ")}
            </p>
          )}

          <ShowMeHow name={ex.name} gender={form.gender} />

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
                  onChange={(e) => updateSet(exIdx, setIdx, "reps", e.target.value)}
                />
                <input
                  type="number" inputMode="decimal" min="0" step="0.5"
                  aria-label={`${ex.name} set ${setIdx + 1} weight`}
                  value={s.weight}
                  placeholder="–"
                  onChange={(e) => updateSet(exIdx, setIdx, "weight", e.target.value)}
                />
                <button
                  type="button"
                  className={styles.tick}
                  aria-pressed={isSetDone(s)}
                  aria-label={`${ex.name} set ${setIdx + 1} done`}
                  disabled={!(Number(s.reps) > 0)}
                  onClick={() => updateSet(exIdx, setIdx, "done", !isSetDone(s))}
                >
                  ✓
                </button>
              </div>
            ))}
          </div>

          <div className={styles.setActions}>
            <button className={styles.setBtn} onClick={() => addSet(exIdx)}>+ Add set</button>
            {ex.sets.length > 1 && (
              <button className={styles.setBtn} onClick={() => removeSet(exIdx)}>− Remove set</button>
            )}
          </div>
        </div>
      ))}

      {/* ── Quick add — bolt an extra exercise onto today's session ── */}
      <div className={styles.addExCard}>
        {adding ? (
          <div className={styles.addExForm}>
            <input
              type="text"
              placeholder="Exercise name"
              value={newExName}
              onChange={(e) => setNewExName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addExercise()}
              autoFocus
            />
            <button className="btn btn-primary btn-sm" onClick={addExercise} disabled={!newExName.trim()}>
              Add
            </button>
            <button className={styles.setBtn} onClick={() => { setAdding(false); setNewExName(""); }}>
              Cancel
            </button>
          </div>
        ) : (
          <button className={styles.addExToggle} onClick={() => setAdding(true)}>
            + Add exercise
          </button>
        )}
      </div>

      {saveFailed && (
        <div className="error-msg" role="alert">
          Your latest changes couldn't be saved. Check your connection, then try again.
          <div className={styles.setActions}>
            <button className={styles.setBtn} onClick={flushSaves}>Try again</button>
            <button className={styles.setBtn} onClick={onBack}>Leave without saving</button>
          </div>
        </div>
      )}

      <button className={`btn ${doneSets ? "btn-primary" : "btn-ghost"}`} onClick={handleDone} disabled={leaving}>
        {leaving ? "Saving…" : doneSets ? "Done for today →" : "← Dashboard"}
      </button>
    </div>
  );
}
