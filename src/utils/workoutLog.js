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

export function isSetDone(set) {
  if (!set) return false;
  if (typeof set.done === "boolean") return set.done;
  return Number(set.reps) > 0;
}

export function hasSetData(set) {
  if (!set) return false;
  return Number(set.reps) > 0 || (set.weight !== "" && set.weight !== undefined && set.weight !== null);
}

export function rowCount(sets) {
  return Array.isArray(sets) ? sets.length : 0;
}

export function findSetAt(sets, index) {
  if (!Array.isArray(sets)) return undefined;
  return sets[index];
}

export function toLoggedExercises(exercises) {
  return (exercises || [])
    .map((ex) => ({
      name: ex.name,
      sets: (ex.sets || []).filter(isSetDone).map((s) => ({
        reps: s.reps,
        weight: s.weight,
        done: true,
      })),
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

export async function loadWorkoutLogs(userId) {
  if (isLocalUser(userId)) {
    try {
      const raw = localStorage.getItem(localKey(userId));
      const list = raw ? JSON.parse(raw) : [];
      return list.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30);
    } catch {
      return [];
    }
  }
  const { data, error } = await supabase
    .from("workout_logs")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .limit(30);
  if (error) { console.error("loadWorkoutLogs:", error.message); return []; }
  return data.map(rowToLog);
}

export function findLogForDate(logs, iso) {
  return logs.find((l) => l.date === iso) || null;
}

export function findLastExerciseLog(logs, exerciseName, beforeIso) {
  for (const log of logs) {
    if (log.date >= beforeIso) continue;
    const ex = log.exercises.find((e) => e.name === exerciseName);
    if (ex) return { date: log.dateLabel, sets: ex.sets };
  }
  return null;
}

// Returns true when persisted cleanly, false on failure (used by WorkoutLog retry banner).
export async function saveWorkoutLog(userId, entry) {
  if (isLocalUser(userId)) {
    try {
      const existing = await loadWorkoutLogs(userId);
      const next = [entry, ...existing.filter((l) => l.date !== entry.date)].slice(0, 30);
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
