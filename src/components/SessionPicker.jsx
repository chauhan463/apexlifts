import styles from "./SessionPicker.module.css";

// Shown when nothing is planned today: train anyway with any session from the plan.
export default function SessionPicker({ plan, nextDay, onPick, onBuildPlan }) {
  if (!plan?.sessions?.length) {
    return (
      <div>
        <h1 className={styles.title}>No plan yet</h1>
        <p className={styles.sub}>Choose your training days and we&apos;ll build your workouts.</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={onBuildPlan}>Build my plan</button>
      </div>
    );
  }

  return (
    <div>
      <h1 className={styles.title}>Rest day</h1>
      <p className={styles.sub}>Want to train anyway? Pick a workout from your plan.</p>
      <ul className={styles.list}>
        {plan.sessions.map((s) => (
          <li key={s.day}>
            <button type="button" className={styles.option} onClick={() => onPick(s)}>
              <span className={styles.name}>{s.session.name}</span>
              <span className={styles.meta}>
                {s.day === nextDay ? `Next up, ${s.day}` : s.day} · {s.session.exercises.length} exercises
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
