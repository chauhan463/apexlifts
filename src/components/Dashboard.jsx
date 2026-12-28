import { useState, useEffect, useCallback } from "react";
import { getTodayLabel, loadPlan, findSessionForToday, findNextSession } from "../utils/trainingPlan";
import { loadWorkoutLogs, findLogForDate, todayISO } from "../utils/workoutLog";
import { ADULT_AGE } from "../utils/calculations";
import { MUSCLES, MUSCLE_LABELS, getMuscleSets, countDoneSets, logsFromPastWeek } from "../utils/muscleMap";
import { loadFood, deleteFood, saveFood } from "../utils/nutrition";
import CheckInBanner from "./CheckInBanner";
import QuickLog from "./QuickLog";
import FoodToday from "./FoodToday";
import ShareWorkout from "./ShareWorkout";
import LoadError from "./LoadError";
import styles from "./Dashboard.module.css";

const MUSCLES_SHOWN = 3;

// "calves", "abs and calves", "forearms, abs, calves and 2 more"
function listMuscles(muscles) {
  const names = muscles.slice(0, MUSCLES_SHOWN).map((m) => MUSCLE_LABELS[m].toLowerCase());
  const more = muscles.length - names.length;
  if (more > 0) return `${names.join(", ")} and ${more} more`;
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
}

function WeekSummary({ logs, onViewProgress }) {
  const iso = todayISO();
  const today = findLogForDate(logs, iso);
  const week = [...logsFromPastWeek(logs, iso), ...(today ? [today] : [])];
  const sets = getMuscleSets(countDoneSets(week.flatMap((log) => log.exercises)));
  const missed = MUSCLES.filter((m) => sets[m] === 0);

  return (
    <button type="button" className={`card ${styles.cardFull} ${styles.week}`} onClick={onViewProgress}>
      <span className={styles.weekText}>
        <strong>
          {week.length === 0 ? "No workouts" : `${week.length} ${week.length === 1 ? "workout" : "workouts"}`} in the last 7 days
        </strong>
        {week.length > 0 && (
          <span>{missed.length ? `Not trained: ${listMuscles(missed)}` : "Every muscle trained"}</span>
        )}
      </span>
      <span className={styles.weekMore}>Progress →</span>
    </button>
  );
}

// Off unless VITE_USE_GEMINI is "true" when the site is built. Quick Log then reads on the device.
const GEMINI_ON = import.meta.env.VITE_USE_GEMINI === "true";

export default function Dashboard({
  profile,
  userId,
  isDemo,
  isGuest,
  onViewPlan,
  onLogWorkout,
  onSaveAccount,
  onViewProgress,
  onApplyRecalibration,
}) {
  const { form, results } = profile;

  const todayLabel = getTodayLabel();
  const todayDate = new Date().toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long",
  });

  const [food, setFood]               = useState(null); // today's entries, or null until loaded
  const [foodFailed, setFoodFailed]   = useState(false);
  const [loading, setLoading]         = useState(true);
  const [loadFailed, setLoadFailed]   = useState(false);
  const [sharing, setSharing]         = useState(false);
  const [attempt, setAttempt]         = useState(0);
  const [plan, setPlan]               = useState(null);
  const [workoutLogs, setWorkoutLogs] = useState([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);
    Promise.all([
      loadPlan(userId, form.goal),
      loadWorkoutLogs(userId, form.weightUnit),
    ]).then(([p, logs]) => {
      if (cancelled) return;
      setPlan(p);
      setWorkoutLogs(logs);
      setLoading(false);
    }).catch((e) => {
      console.error(e);
      if (!cancelled) setLoadFailed(true);
    });
    return () => { cancelled = true; };
  }, [userId, form.goal, form.weightUnit, attempt]);

  const refreshFood = useCallback(() => {
    setFoodFailed(false);
    return loadFood(userId, todayISO()).then(setFood, (e) => { console.error(e); setFoodFailed(true); });
  }, [userId]);
  useEffect(() => { refreshFood(); }, [refreshFood]);

  // Quick Log changed something: show it without the loading screen.
  const refresh = async () => {
    await Promise.all([
      refreshFood(),
      loadWorkoutLogs(userId, form.weightUnit).then(setWorkoutLogs, console.error),
    ]);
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
        <p className={styles.loadingNote}>Loading your dashboard…</p>
      </div>
    );
  }

  const todaysLog     = findLogForDate(workoutLogs, todayISO());
  const todaysSession = findSessionForToday(plan, todayLabel, todaysLog);
  const nextSession   = todaysSession ? null : findNextSession(plan, todayLabel);
  // A rest-day workout whose session has left the plan only has what was logged.
  const todaysExercises = todaysSession?.session.exercises.length
    ? todaysSession.session.exercises
    : todaysLog?.exercises.map((ex) => ex.name) ?? [];

  return (
    <div className={styles.wrap}>
      {(isDemo || isGuest) && (
        <div className={isDemo ? styles.demoBanner : styles.guestBanner}>
          <span className={styles.bannerText}>
            {isDemo ? "You're viewing demo data." : "Your plan is saved on this device only."}
          </span>
          <button type="button" className={styles.bannerBtn} onClick={onSaveAccount}>
            {isDemo ? "Create my own" : "Save to an account"}
          </button>
        </div>
      )}

      <div className={styles.greetHead}>
        <div className={styles.eyebrow}>{todayDate}</div>
        <h1 className={styles.greet}>{form.name ? `Hey ${form.name} 👋` : "Welcome back 👋"}</h1>
      </div>

      <CheckInBanner
        key={userId}
        form={form}
        results={results}
        weighedAt={profile.savedAt}
        userId={userId}
        onApply={onApplyRecalibration}
      />

      <QuickLog
        userId={userId}
        unit={form.weightUnit}
        goal={form.goal}
        plan={plan}
        // Google's terms don't allow Gemini for under-18s, and guests have no sign-in to check.
        useAI={GEMINI_ON && !isDemo && !isGuest && parseInt(form.age) >= ADULT_AGE}
        onChange={refresh}
      />

      <div className={styles.grid}>
        <div className={styles.col}>
          <div className={`card ${styles.cardFull} ${styles.heroCard}`}>
            <div className={styles.cardHeadRow}>
              <div className="section-label" style={{ marginBottom: 0 }}>Today&apos;s workout</div>
              {todaysLog && <span className={styles.loggedBadge}>✓ Logged</span>}
            </div>

            {!plan && !todaysSession && (
              <div className={styles.empty}>
                <p>You haven&apos;t built a training plan yet.</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onViewPlan()}>
                  Build my plan
                </button>
              </div>
            )}

            {todaysSession && (
              <>
                <div className={styles.sessionName}>{todaysSession.session.name}</div>
                <ul className={styles.exList}>
                  {todaysExercises.map((ex) => (
                    <li key={ex}>{ex}</li>
                  ))}
                </ul>
                <button type="button" className={`btn ${todaysLog ? "btn-ghost" : "btn-primary"} ${styles.cta}`} onClick={onLogWorkout}>
                  {todaysLog ? "Open today's workout" : "Start workout"}
                </button>
                {todaysLog && (
                  <button type="button" className={`btn btn-ghost ${styles.cta}`} aria-expanded={sharing} onClick={() => setSharing(!sharing)}>
                    {sharing ? "Hide share card" : "Share today's workout"}
                  </button>
                )}
                {todaysLog && sharing && (
                  <div className={styles.share}>
                    <ShareWorkout
                      sessionName={todaysLog.sessionName}
                      dateLabel={todaysLog.dateLabel}
                      exercises={todaysLog.exercises}
                      logs={workoutLogs}
                      iso={todaysLog.date}
                      unit={form.weightUnit}
                    />
                  </div>
                )}
              </>
            )}

            {plan && !todaysSession && (
              <div className={styles.rest}>
                <div className={styles.restLabel}>Rest day</div>
                {nextSession && (
                  <p className={styles.restNext}>
                    Next up: <strong>{nextSession.day}</strong>, {nextSession.session.name}
                  </p>
                )}
                <button type="button" className="btn btn-ghost btn-sm" onClick={onLogWorkout}>Train anyway</button>
              </div>
            )}
          </div>
        </div>

        <div className={styles.col}>
          {plan && <WeekSummary logs={workoutLogs} onViewProgress={onViewProgress} />}

          <FoodToday
            targets={results}
            entries={food}
            failed={foodFailed}
            onRetry={refreshFood}
            onDelete={async (id) => { const ok = await deleteFood(userId, [id]); await refreshFood(); return ok; }}
            onRestore={async (entry) => { const ok = await saveFood(userId, [entry]); await refreshFood(); return ok; }}
          />
        </div>
      </div>
    </div>
  );
}
