import { useState, useEffect } from "react";
import { DAYS } from "../../constants";
import { loadPlan, savePlan } from "../../utils/trainingPlan";
import LoadError from "../LoadError";
import DayEditor from "./DayEditor";
import styles from "./TrainingPlan.module.css";

// Static training templates by goal
const TEMPLATES = {
  "Lose fat": {
    push:  { name: "Push — Chest & Shoulders", exercises: ["Bench Press 4×8", "Overhead Press 3×10", "Incline Dumbbell Press 3×10", "Lateral Raises 3×15", "Tricep Pushdown 3×12"] },
    pull:  { name: "Pull — Back & Biceps",     exercises: ["Barbell Row 4×8", "Lat Pulldown 3×10", "Seated Cable Row 3×12", "Face Pulls 3×15", "Barbell Curl 3×10"] },
    legs:  { name: "Legs — Squat Focus",       exercises: ["Squat 4×8", "Romanian Deadlift 3×10", "Leg Press 3×12", "Walking Lunges 3×12", "Calf Raises 4×15"] },
    upper: { name: "Upper Body",               exercises: ["Bench Press 3×8", "Barbell Row 3×8", "Overhead Press 3×10", "Lat Pulldown 3×10", "Dumbbell Curl 3×12"] },
    lower: { name: "Lower Body",               exercises: ["Squat 4×8", "Romanian Deadlift 3×10", "Leg Curl 3×12", "Step-Ups 3×10", "Calf Raises 4×15"] },
    full:  { name: "Full Body",                exercises: ["Squat 3×8", "Bench Press 3×8", "Barbell Row 3×8", "Overhead Press 3×10", "Romanian Deadlift 3×10"] },
  },
  "Build muscle": {
    push:  { name: "Push — Chest & Shoulders", exercises: ["Bench Press 4×6", "Incline Press 4×8", "Overhead Press 3×8", "Cable Fly 3×12", "Skull Crushers 3×10"] },
    pull:  { name: "Pull — Back & Biceps",     exercises: ["Weighted Pull-Ups 4×6", "Barbell Row 4×8", "Chest-Supported Row 3×10", "Hammer Curl 3×10", "Rear Delt Fly 3×15"] },
    legs:  { name: "Legs — Hypertrophy",       exercises: ["Squat 4×8", "Hack Squat 3×10", "Romanian Deadlift 4×8", "Leg Extension 3×15", "Leg Curl 3×12"] },
    upper: { name: "Upper Hypertrophy",        exercises: ["Bench Press 4×8", "Weighted Pull-Ups 4×6", "Overhead Press 3×10", "Cable Row 3×12", "Incline Curl 3×10"] },
    lower: { name: "Lower Hypertrophy",        exercises: ["Squat 4×8", "Romanian Deadlift 4×8", "Leg Press 4×12", "Leg Curl 3×12", "Calf Raises 5×15"] },
    full:  { name: "Full Body Hypertrophy",    exercises: ["Squat 3×8", "Bench Press 3×8", "Weighted Pull-Ups 3×6", "Overhead Press 3×10", "Romanian Deadlift 3×10"] },
  },
};

/**
 * Day-count → split pattern.
 *
 * Chosen to hit each muscle group ≥2×/week wherever the day count allows —
 * training frequency is a bigger hypertrophy driver than session volume once
 * weekly sets are held constant (Schoenfeld, Ogborn & Krieger, Sports Med 2016).
 * A 3-day Push/Pull/Legs split (each muscle trained once/week) is a common
 * beginner default but is the *lowest*-frequency option at that day count —
 * Upper/Lower or Full Body both roughly double effective frequency for the
 * same weekly volume, so those are preferred here.
 */
const SEQUENCES = {
  1: ["full"],                                                  // Full Body — only one session/week, nothing to rotate
  2: ["upper", "lower"],                                        // U/L — max frequency achievable at 2 days (1×/muscle)
  3: ["full", "full", "full"],                                  // Full Body every other day — 3×/week per muscle
  4: ["upper", "lower", "upper", "lower"],                      // U/L/U/L — 2×/week per muscle
  5: ["push", "pull", "legs", "upper", "lower"],                // PPL + U/L — chest/back/shoulders/legs all 2×/week
  6: ["push", "pull", "legs", "push", "pull", "legs"],          // PPL ×2 — every muscle 2×/week
  7: ["push", "pull", "legs", "push", "pull", "legs", "full"],  // PPL ×2 + a Full Body top-up day
};

const SEQUENCE_LABELS = {
  1: "Full Body",
  2: "Upper / Lower",
  3: "Full Body — every other day",
  4: "Upper / Lower / Upper / Lower",
  5: "Push / Pull / Legs / Upper / Lower",
  6: "Push / Pull / Legs ×2",
  7: "Push / Pull / Legs ×2 + Full Body",
};

// Assign workout types to selected days
const buildPlan = (selectedDays, goal) => {
  const template = TEMPLATES[goal] || TEMPLATES["Build muscle"];
  const n = selectedDays.length;
  const seq = SEQUENCES[n] || SEQUENCES[3];
  return selectedDays.map((day, i) => ({
    day,
    session: template[seq[i]] || template.full,
  }));
};

export default function TrainingPlan({ form, results, userId }) {
  const [loading, setLoading]           = useState(true);
  const [selectedDays, setSelectedDays] = useState([]);
  const [plan, setPlan]                 = useState(null);
  const [loadFailed, setLoadFailed]     = useState(false);
  const [attempt, setAttempt]           = useState(0);
  const [editing, setEditing]           = useState(false); // changing the days of an existing plan
  const [editDay, setEditDay]           = useState(null);  // the day whose exercises are being edited
  const [saving, setSaving]             = useState(false);
  const [saveFailed, setSaveFailed]     = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadFailed(false);
    loadPlan(userId, form.goal).then((p) => {
      if (cancelled) return;
      setSelectedDays(p?.selectedDays || []);
      setPlan(p?.sessions || null);
      setLoading(false);
    }).catch((e) => {
      console.error(e);
      if (!cancelled) setLoadFailed(true);
    });
    return () => { cancelled = true; };
  }, [userId, form.goal, attempt]);

  const toggleDay = (d) =>
    setSelectedDays((ds) =>
      ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d]
    );

  const cancelEditing = () => {
    setSelectedDays(plan.map((p) => p.day));
    setSaveFailed(false);
    setEditing(false);
  };

  const generate = async (rebuild) => {
    if (!selectedDays.length) return;
    // Sort days in Mon→Sun order
    const ordered = DAYS.filter(d => selectedDays.includes(d));
    // The same number of days means the same split, so keep the workouts and only move them.
    const sessions = !rebuild && plan?.length === ordered.length
      ? plan.map((p, i) => ({ ...p, day: ordered[i] }))
      : buildPlan(ordered, form.goal);
    setSaving(true);
    setSaveFailed(false);
    const saved = await store(sessions);
    setSaving(false);
    if (saved) setEditing(false);
    else setSaveFailed(true);
  };

  // Shows the new plan only once it's saved.
  const store = async (sessions) => {
    const saved = await savePlan(userId, { goal: form.goal, selectedDays: sessions.map((s) => s.day), sessions });
    if (saved) setPlan(sessions);
    return saved;
  };

  const daysLike = ({ day, session }) =>
    plan.filter((p) => p.day !== day && JSON.stringify(p.session) === JSON.stringify(session)).map((p) => p.day);

  const saveDay = async (entry, session, alsoSameDays) => {
    const days = [entry.day, ...(alsoSameDays ? daysLike(entry) : [])];
    const saved = await store(plan.map((p) => (days.includes(p.day) ? { ...p, session, edited: true } : p)));
    if (saved) setEditDay(null);
    return saved;
  };

  if (loadFailed) return <LoadError what="your training plan" onRetry={() => setAttempt((n) => n + 1)} />;

  if (loading) {
    return (
      <div>
        <p className={styles.desc}>Loading your training plan…</p>
      </div>
    );
  }

  if (!plan || editing) {
    const count = selectedDays.length;
    const moving = plan?.length === count;
    const unchanged = moving && plan.every((p) => selectedDays.includes(p.day));
    const losesEdits = editing && count > 0 && !moving && plan.some((p) => p.edited);
    return (
      <div>
        <div className="section-label">Training days</div>
        <p className={styles.desc}>Which days can you train? We&apos;ll build your workouts around them.</p>

        <div className={styles.dayGrid}>
          {DAYS.map((d) => (
            <button
              type="button"
              key={d}
              aria-pressed={selectedDays.includes(d)}
              className={`${styles.dayBtn}${selectedDays.includes(d) ? ` ${styles.dayOn}` : ""}`}
              onClick={() => toggleDay(d)}
            >
              {d}
              <span className={styles.dayCheck} aria-hidden="true">
                {selectedDays.includes(d) ? "✓" : "+"}
              </span>
            </button>
          ))}
        </div>

        {count > 0 && <p className={styles.patternHint}>{SEQUENCE_LABELS[count]}</p>}

        {editing && moving && !unchanged && <p className={styles.patternHint}>Your workouts stay the same and move to these days.</p>}
        {losesEdits && (
          <p className={styles.warn}>A {count}-day plan needs new workouts, so the changes you made to yours will be lost.</p>
        )}
        {saveFailed && <p className={styles.warn} role="alert">Couldn&apos;t save your plan. Check your connection, then try again.</p>}

        <button type="button" className="btn btn-primary" disabled={!count || unchanged || saving} onClick={() => generate(false)}>
          {saving ? "Saving…" : !count ? "Pick at least one day" : unchanged ? "Pick different days" : moving ? "Move my workouts" : `Build my ${count}-day plan`}
        </button>
        {editing && moving && plan.some((p) => p.edited) && (
          <button type="button" className="btn btn-ghost" disabled={saving} onClick={() => generate(true)}>Undo all my workout changes</button>
        )}
        {editing && (
          <button type="button" className="btn btn-ghost" disabled={saving} onClick={cancelEditing}>Keep my current plan</button>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className={styles.planOut}>
        <div className={styles.planLabel}>{SEQUENCE_LABELS[plan.length] || ""}</div>
        {plan.map((entry) => {
          const { day, session } = entry;
          return (
            <div className={styles.planDay} key={day}>
              {editDay === day ? (
                <DayEditor
                  day={day}
                  session={session}
                  sameDays={daysLike(entry)}
                  gender={form.gender}
                  onSave={(next, also) => saveDay(entry, next, also)}
                  onCancel={() => setEditDay(null)}
                />
              ) : (
                <>
                  <div className={styles.planDayHead}>
                    <div className={styles.planDayName}>{day} — <span>{session.name}</span></div>
                    {editDay === null && (
                      <button type="button" className={styles.editBtn} aria-label={`Edit ${day}`} onClick={() => setEditDay(day)}>Edit</button>
                    )}
                  </div>
                  <ul className={styles.planExList}>
                    {session.exercises.map((ex) => (
                      <li key={ex}>{ex}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          );
        })}
      </div>
      {editDay === null && <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>Change my training days</button>}
    </div>
  );
}
