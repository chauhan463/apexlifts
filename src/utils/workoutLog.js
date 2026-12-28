import { supabase } from "../lib/supabaseClient";
import { DEMO_USER_ID, GUEST_USER_ID } from "./demoData";

const localKey = (userId) => `apexlifts_logs_${userId || GUEST_USER_ID}`;

function isLocalUser(userId) {
  return !userId || userId === DEMO_USER_ID || userId === GUEST_USER_ID || !supabase;
}

export function todayISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Only ticked sets count. Logs from before the tick button have no flag, and
// that version saved the whole plan as soon as the screen was opened.
export function isSetDone(set) {
  return set?.done === true;
}

export function hasSetData(set) {
  if (!set) return false;
  return Number(set.reps) > 0 || (set.weight !== "" && set.weight !== undefined && set.weight !== null);
}

// Saved sets carry `idx`, their row on the screen, because unticked rows
// aren't saved. Sets saved before that fall back to their place in the list.
export function rowCount(sets) {
  return Math.max(0, ...(sets || []).map((s, i) => (s.idx ?? i) + 1));
}

export function findSetAt(sets, index) {
  return (sets || []).find((s, i) => (s.idx ?? i) === index);
}

export function toLoggedExercises(exercises, unit) {
  return (exercises || [])
    .map((ex) => ({
      name: ex.name,
      ...(unit && { unit }),
      sets: (ex.sets || [])
        .map((s, idx) => ({ reps: s.reps, weight: s.weight, done: s.done, idx, ...(s.rpe && { rpe: s.rpe }) }))
        .filter(isSetDone),
    }))
    .filter((ex) => ex.sets.length > 0);
}

function rowToLog(row) {
  return {
    date: row.date,
    dateLabel: row.date_label,
    day: row.day,
    sessionName: row.session_name,
    goal: row.goal,
    exercises: row.exercises,
    loggedAt: new Date(row.logged_at).getTime(),
  };
}

const MAX_LOGS = 1000; // years of training, so records cover the whole history

function readLocalLogs(userId) {
  try {
    const raw = localStorage.getItem(localKey(userId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function convertWeight(weight, from, to) {
  const n = Number(weight);
  if (!from || !to || from === to || !(n > 0)) return weight;
  return Math.round((to === "lbs" ? n * 2.20462 : n * 0.453592) * 10) / 10;
}

// Keeps ticked sets only, drops logs left empty, and converts weights that
// were logged in the other unit. Stored data is not changed.
function cleanLogs(logs, unit) {
  return logs
    .map((log) => ({
      ...log,
      exercises: (log.exercises || [])
        .map((ex) => ({
          name: ex.name,
          sets: (ex.sets || []).filter(isSetDone).map((s) => ({ ...s, weight: convertWeight(s.weight, ex.unit, unit) })),
        }))
        .filter((ex) => ex.sets.length > 0),
    }))
    .filter((log) => log.exercises.length > 0);
}

// Newest first, with weights in `unit`. Throws when they couldn't be loaded, because an
// empty list would let the next save replace today's workout.
export async function loadWorkoutLogs(userId, unit) {
  if (isLocalUser(userId)) {
    return cleanLogs(readLocalLogs(userId).sort((a, b) => (a.date < b.date ? 1 : -1)), unit);
  }
  const { data, error } = await supabase
    .from("workout_logs")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .limit(MAX_LOGS);
  if (error) throw new Error(`loadWorkoutLogs: ${error.message}`);
  return cleanLogs(data.map(rowToLog), unit);
}

export function findLogForDate(logs, iso) {
  return logs.find((l) => l.date === iso) || null;
}

export function findLastExerciseLog(logs, exerciseName, beforeIso) {
  for (const log of logs) {
    if (log.date >= beforeIso) continue;
    const ex = log.exercises.find((e) => e.name === exerciseName);
    if (ex) return { date: log.dateLabel, iso: log.date, sets: ex.sets };
  }
  return null;
}

// Returns true when persisted cleanly, false on failure (used by WorkoutLog retry banner).
export async function saveWorkoutLog(userId, entry) {
  if (isLocalUser(userId)) {
    try {
      const next = [entry, ...readLocalLogs(userId).filter((l) => l.date !== entry.date)].slice(0, MAX_LOGS);
      localStorage.setItem(localKey(userId), JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }
  const { error } = await supabase.from("workout_logs").upsert({
    user_id: userId,
    date: entry.date,
    date_label: entry.dateLabel,
    day: entry.day,
    session_name: entry.sessionName,
    goal: entry.goal,
    exercises: entry.exercises,
    logged_at: new Date(entry.loggedAt).toISOString(),
  });
  if (error) {
    console.error("saveWorkoutLog:", error.message);
    return false;
  }
  return true;
}
