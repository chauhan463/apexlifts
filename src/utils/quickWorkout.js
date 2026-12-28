import { getExerciseDemo, isSameExercise } from "./exerciseDemos";
import { getTodayLabel, getTodaysSession, parseExercise } from "./trainingPlan";
import { findLogForDate, loadWorkoutLogs, rowCount, saveWorkoutLog, todayISO } from "./workoutLog";
import { dateLabel } from "./recalibrate";

// Adds finished sets to today's workout, starting one if needed. Existing sets are kept.
// Returns the workout as it was before, for undo. Throws if anything fails.
export async function addSetsToToday({ userId, unit, goal, plan, exercises }) {
  const iso = todayISO();
  const day = getTodayLabel();
  const logs = await loadWorkoutLogs(userId, unit); // fresh, so sets from another device aren't lost
  const planned = getTodaysSession(plan, day)?.session;
  const saved = findLogForDate(logs, iso);

  const before = {
    date: iso,
    dateLabel: dateLabel(Date.now()),
    day,
    sessionName: planned?.name ?? "Quick log",
    goal,
    ...saved,
    // loadWorkoutLogs has converted the weights to `unit`
    exercises: (saved?.exercises ?? []).map((ex) => ({ name: ex.name, unit, sets: ex.sets.map((s, i) => ({ ...s, idx: s.idx ?? i })) })),
    loggedAt: Date.now(),
  };

  // Use the name it already goes by today, in the plan or in past workouts.
  const known = [
    ...before.exercises.map((ex) => ex.name),
    ...(planned?.exercises ?? []).map((text) => parseExercise(text).name),
    ...logs.flatMap((log) => log.exercises.map((ex) => ex.name)),
  ];
  const after = { ...before, exercises: before.exercises.map((ex) => ({ ...ex, sets: [...ex.sets] })) };
  for (const { name: typed, sets, reps, weight, rpe } of exercises) {
    const name = known.find((other) => isSameExercise(other, typed)) ?? getExerciseDemo(typed)?.name ?? typed;
    let exercise = after.exercises.find((ex) => ex.name === name);
    if (!exercise) after.exercises.push(exercise = { name, unit, sets: [] });
    const first = rowCount(exercise.sets);
    for (let i = 0; i < sets; i++) {
      exercise.sets.push({ reps, weight: weight || "", done: true, idx: first + i, ...(rpe && { rpe }) });
    }
  }
  if (!(await saveWorkoutLog(userId, after))) throw new Error("addSetsToToday: not saved");
  return before;
}
