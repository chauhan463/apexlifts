import { useState, useEffect, useRef } from "react";
import { getTodayLabel, loadPlan, getTodaysSession, findNextSession, findSessionForToday, parseExercise } from "../utils/trainingPlan";
import {
  loadWorkoutLogs, todayISO, findLogForDate, findLastExerciseLog, saveWorkoutLog,
  isSetDone, hasSetData, toLoggedExercises, findSetAt, rowCount,
} from "../utils/workoutLog";
import {
  getBests, setsBefore, findNewRecords, suggestWeight, getVolume, restSecondsFor,
} from "../utils/strength";
import { unlockSound } from "../utils/restSound";
import { getExerciseDemo, isSameExercise } from "../utils/exerciseDemos";
import LoadError from "./LoadError";
import AddExercise from "./AddExercise";
import SessionPicker from "./SessionPicker";
import WorkoutDock from "./WorkoutDock";
import WorkoutSummary from "./WorkoutSummary";
import ExerciseSets from "./ExerciseSets";
import styles from "./WorkoutLog.module.css";

const isFinished = (ex) => ex.sets.every(isSetDone);

// First exercise with sets left, looking from `from` onwards and then from the top.
function nextUnfinished(exercises, from) {
  const after = exercises.findIndex((ex, i) => i >= from && !isFinished(ex));
  const any = after >= 0 ? after : exercises.findIndex((ex) => !isFinished(ex));
  return any >= 0 ? any : null;
}

// Rows for each exercise in a session: today's saved sets where there are any,
// otherwise the plan's reps with last time's weights.
function buildExercises(sess, logs, iso, unit) {
  const existing = findLogForDate(logs, iso);
  const planned = sess.session.exercises.map((exStr) => {
    const parsed = parseExercise(exStr);
    const existingSets = existing?.exercises.find((e) => e.name === parsed.name)?.sets;
    const lastLog = findLastExerciseLog(logs, parsed.name, iso);
    const setCount = Math.max(parsed.sets, rowCount(existingSets));
    const sets = Array.from({ length: setCount }, (_, i) => (
      [findSetAt(existingSets, i)].find((s) => s && hasSetData(s))
        ?? { reps: parsed.reps, weight: (findSetAt(lastLog?.sets, i) ?? lastLog?.sets.at(-1))?.weight ?? "", done: false }
    ));
    return {
      name: parsed.name, target: `${parsed.sets}×${parsed.reps}`, lastLog, sets, custom: false,
      targetReps: parsed.reps,
      suggestion: suggestWeight({ lastLog, targetSets: parsed.sets, targetReps: parsed.reps, unit, iso }),
    };
  });

  // Carry over any ad-hoc exercises from a prior save of today's log —
  // they aren't part of the template, so they're not in `sess.session.exercises`.
  const templateNames = new Set(planned.map((e) => e.name));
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
  return [...planned, ...carriedCustom];
}

export default function WorkoutLog({ profile, userId, onBack, onBuildPlan }) {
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
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt]     = useState(0);
  const [plan, setPlan]           = useState(null);
  const [session, setSession]     = useState(null); // { day, session: { name, exercises[] } } or null
  const [exercises, setExercises] = useState([]);
  const [logs, setLogs]           = useState([]); // earlier workouts, for the 7-day body map
  const [adding, setAdding]       = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [leaving, setLeaving]     = useState(false);
  const [finished, setFinished]   = useState(false); // showing the summary
  const [openIdx, setOpenIdx]     = useState(0);     // the one exercise shown in full, or null
  const [rest, setRest]           = useState(null);  // { id, seconds } while resting
  const openCard   = useRef(null);
  const scrollNext = useRef(false); // set when the app, not a tap, opened the next exercise
  const lastQueued = useRef(null); // JSON of the ticked sets last loaded or sent for saving
  const pending    = useRef(null); // newest unsaved entry
  const saving     = useRef(null); // promise of the save in flight

  const openSession = (sess, logs) => {
    const initial = buildExercises(sess, logs, iso, unit);
    lastQueued.current = JSON.stringify(toLoggedExercises(initial, unit));
    setSession(sess);
    setExercises(initial);
    setOpenIdx(nextUnfinished(initial, 0));
  };

  // Back to the picker. Only offered with nothing ticked, so today's log is empty.
  const changeSession = () => {
    setRest(null);
    setLogs((prev) => prev.filter((l) => l.date !== iso));
    setSession(null);
  };

  // Load plan + prior logs once, then hydrate today's exercise/set state from them.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);
    (async () => {
      const [plan, logs] = await Promise.all([loadPlan(userId, form.goal), loadWorkoutLogs(userId, unit)]);
      const sess = findSessionForToday(plan, todayLabel, findLogForDate(logs, iso));
      if (cancelled) return;
      setPlan(plan);
      setLogs(logs);
      if (sess) openSession(sess, logs);
      setLoading(false);
    })().catch((e) => {
      console.error(e);
      if (!cancelled) setLoadFailed(true);
    });
    return () => { cancelled = true; };
  }, [userId, form.goal, attempt]);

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
    const logged = toLoggedExercises(exercises, unit);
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
    const saved = await flushSaves();
    setLeaving(false);
    if (!saved) return;
    if (!exercises.some((ex) => ex.sets.some(isSetDone))) { onBack(); return; }
    setRest(null);
    setFinished(true);
    window.scrollTo(0, 0);
  };

  // Ticking a set starts the rest timer, unless it was the last one.
  const toggleSet = (exIdx, setIdx) => {
    const ex = exercises[exIdx];
    const done = !isSetDone(ex.sets[setIdx]);
    updateSet(exIdx, setIdx, "done", done);
    if (!done) { setRest(null); return; }
    unlockSound();
    const setsLeft = exercises.reduce((n, e) => n + e.sets.filter((s) => !isSetDone(s)).length, 0) - 1;
    const reps = ex.targetReps ?? Number(ex.sets[setIdx].reps);
    setRest(setsLeft > 0 ? { id: Date.now(), seconds: restSecondsFor(reps) } : null);
    // That was the exercise's last set, so move on to the next one.
    if (ex.sets.every((s, i) => i === setIdx || isSetDone(s))) {
      const after = exercises.map((e, i) => i !== exIdx ? e : { ...e, sets: [{ done: true }] });
      scrollNext.current = true;
      setOpenIdx(nextUnfinished(after, exIdx + 1));
    }
  };

  // Fills the suggested weight into the sets still to do.
  const applySuggestion = (exIdx) => {
    setExercises((prev) => prev.map((ex, i) => i !== exIdx ? ex : {
      ...ex,
      sets: ex.sets.map((s) => isSetDone(s) ? s : { ...s, weight: ex.suggestion.weight }),
    }));
  };

  useEffect(() => {
    if (!scrollNext.current) return;
    scrollNext.current = false;
    openCard.current?.scrollIntoView({ block: "nearest" });
  }, [openIdx]);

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

  const addExercise = (typed) => {
    setAdding(false);
    scrollNext.current = true;
    const already = exercises.findIndex((ex) => isSameExercise(ex.name, typed));
    if (already >= 0) { setOpenIdx(already); return; }
    // Keep the name it was logged under before, so its history and records carry on.
    const past = logs.flatMap((l) => l.exercises).find((ex) => isSameExercise(ex.name, typed));
    const name = past?.name ?? getExerciseDemo(typed)?.name ?? typed;
    const lastLog = findLastExerciseLog(logs, name, iso);
    setExercises((prev) => [...prev, {
      name, target: "added by you", lastLog, custom: true,
      sets: lastLog
        ? lastLog.sets.map(({ reps, weight }) => ({ reps, weight, done: false }))
        : [{ reps: "", weight: "", done: false }],
    }]);
    setOpenIdx(exercises.length);
  };

  const removeExercise = (exIdx) => {
    const remaining = exercises.filter((_, i) => i !== exIdx);
    setExercises(remaining);
    setOpenIdx(nextUnfinished(remaining, exIdx));
  };

  if (loadFailed) {
    return (
      <div className={styles.wrap}>
        <LoadError what="your workouts" onRetry={() => setAttempt((n) => n + 1)} />
      </div>
    );
  }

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
        <SessionPicker
          plan={plan}
          nextDay={findNextSession(plan, todayLabel)?.day}
          onPick={(sess) => openSession(sess, logs)}
          onBuildPlan={onBuildPlan}
        />
        <button className="btn btn-ghost" onClick={onBack}>← Dashboard</button>
      </div>
    );
  }

  const totalSets = exercises.reduce((n, ex) => n + ex.sets.length, 0);
  const doneSets  = exercises.reduce((n, ex) => n + ex.sets.filter(isSetDone).length, 0);

  const stats = exercises.map((ex) => {
    const best = getBests(ex.name, setsBefore(logs, ex.name, iso));
    return { best, records: findNewRecords(best, getBests(ex.name, ex.sets.filter(isSetDone)), unit) };
  });

  if (finished) {
    const logged = toLoggedExercises(exercises);
    const lastSame = logs.find((l) => l.date < iso && l.sessionName === session.session.name);
    return (
      <WorkoutSummary
        sessionName={session.session.name}
        doneSets={doneSets}
        totalSets={totalSets}
        exerciseCount={logged.length}
        volume={getVolume(logged)}
        lastVolume={lastSame ? getVolume(lastSame.exercises) : 0}
        records={exercises.map((ex, i) => ({ name: ex.name, lines: stats[i].records })).filter((r) => r.lines.length > 0)}
        unit={unit}
        dateLabel={dateLabel}
        map={{ today: exercises, logs, iso }}
        onContinue={() => setFinished(false)}
        onDone={onBack}
      />
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div className={styles.eyebrow}>Today's workout</div>
        <h1 className={styles.title}>{session.session.name}</h1>
        {doneSets === 0 && <p className={styles.progress}>Tap ✓ after each set.</p>}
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

      <div className={styles.exList}>
        {exercises.map((ex, exIdx) => {
          const open = exIdx === openIdx;
          const done = ex.sets.filter(isSetDone).length;
          return (
            <section className={`${styles.ex}${open ? ` ${styles.exOpen}` : ""}`} key={exIdx} ref={open ? openCard : null}>
              <h2>
                <button
                  type="button"
                  className={styles.exToggle}
                  aria-expanded={open}
                  onClick={() => setOpenIdx(open ? null : exIdx)}
                >
                  <span className={styles.exName}>{ex.name}</span>
                  <span role="status">
                    {stats[exIdx].records.length > 0 && <span className={styles.recordTag}>New record</span>}
                  </span>
                  <span className={`${styles.exCount}${isFinished(ex) ? ` ${styles.exFinished}` : ""}`}>
                    {isFinished(ex) && "✓ "}{done}/{ex.sets.length}
                  </span>
                </button>
              </h2>
              {open && (
                <ExerciseSets
                  ex={ex}
                  unit={unit}
                  gender={form.gender}
                  best={stats[exIdx].best}
                  records={stats[exIdx].records}
                  onUpdate={(setIdx, field, value) => updateSet(exIdx, setIdx, field, value)}
                  onToggle={(setIdx) => toggleSet(exIdx, setIdx)}
                  onUseSuggestion={() => applySuggestion(exIdx)}
                  onAddSet={() => addSet(exIdx)}
                  onRemoveSet={() => removeSet(exIdx)}
                  onRemove={() => removeExercise(exIdx)}
                />
              )}
            </section>
          );
        })}
      </div>

      {/* ── Quick add — bolt an extra exercise onto today's session ── */}
      <div className={styles.addExCard}>
        {adding ? (
          <AddExercise
            gender={form.gender}
            current={exercises.map((ex) => ex.name)}
            onAdd={addExercise}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <button className={styles.addExToggle} onClick={() => setAdding(true)}>
            + Add exercise
          </button>
        )}
      </div>

      {doneSets === 0 && (
        <>
          {!getTodaysSession(plan, todayLabel) && (
            <button className="btn btn-ghost" onClick={changeSession}>Choose a different workout</button>
          )}
          <button className="btn btn-ghost" onClick={handleDone} disabled={leaving}>← Dashboard</button>
        </>
      )}

      <div className={styles.dockSpace} />
      <WorkoutDock
        doneSets={doneSets}
        totalSets={totalSets}
        rest={rest}
        onRestClose={() => setRest(null)}
        onFinish={handleDone}
        saving={leaving}
      />
    </div>
  );
}
