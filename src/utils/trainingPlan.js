import { DAYS } from "../constants";
import { supabase } from "../lib/supabaseClient";
import { DEMO_USER_ID, GUEST_USER_ID } from "./demoData";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const localKey = (userId) => `apexlifts_plan_${userId || GUEST_USER_ID}`;

function isLocalUser(userId) {
  return !userId || userId === DEMO_USER_ID || userId === GUEST_USER_ID || !supabase;
}

export function getTodayLabel(date = new Date()) {
  return WEEKDAY_LABELS[date.getDay()];
}

// Null when there's no plan for this goal. Throws when that couldn't be checked.
export async function loadPlan(userId, goal) {
  if (isLocalUser(userId)) {
    try {
      const raw = localStorage.getItem(localKey(userId));
      const data = raw ? JSON.parse(raw) : null;
      if (!data || data.goal !== goal) return null;
      return data;
    } catch {
      return null;
    }
  }
  const { data, error } = await supabase
    .from("training_plans")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`loadPlan: ${error.message}`);
  if (!data || data.goal !== goal) return null;
  return {
    goal: data.goal,
    selectedDays: data.selected_days,
    sessions: data.sessions,
    builtAt: new Date(data.built_at).getTime(),
  };
}

// Returns true once saved.
export async function savePlan(userId, { goal, selectedDays, sessions }) {
  const payload = { goal, selectedDays, sessions, builtAt: Date.now() };
  if (isLocalUser(userId)) {
    try {
      localStorage.setItem(localKey(userId), JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }
  const { error } = await supabase.from("training_plans").upsert({
    user_id: userId,
    goal,
    selected_days: selectedDays,
    sessions,
    built_at: new Date(payload.builtAt).toISOString(),
  });
  if (error) console.error("savePlan:", error.message);
  return !error;
}

export function getTodaysSession(plan, todayLabel = getTodayLabel()) {
  if (!plan?.selectedDays?.includes(todayLabel)) return null;
  return plan.sessions.find((s) => s.day === todayLabel) || null;
}

// Today's planned session or, on a rest day, the one already logged today.
export function findSessionForToday(plan, todayLabel, todaysLog) {
  const planned = getTodaysSession(plan, todayLabel);
  if (planned || !todaysLog) return planned;
  return plan?.sessions?.find((s) => s.session.name === todaysLog.sessionName)
    ?? { day: todayLabel, session: { name: todaysLog.sessionName, exercises: [] } }; // plan has changed since
}

export function findNextSession(plan, todayLabel = getTodayLabel()) {
  if (!plan?.sessions?.length) return null;
  const todayIdx = DAYS.indexOf(todayLabel);
  for (let i = 1; i <= 7; i++) {
    const label = DAYS[(todayIdx + i) % 7];
    const found = plan.sessions.find((s) => s.day === label);
    if (found) return found;
  }
  return null;
}

// The reverse of parseExercise.
export const formatExercise = ({ name, sets, reps }) => `${name} ${Number(sets)}×${Number(reps)}`;

// "Bench Press 4×8" -> { name: "Bench Press", sets: 4, reps: 8 }
export function parseExercise(str) {
  const match = str.match(/^(.+?)\s+(\d+)×(\d+)$/);
  if (!match) return { name: str, sets: 3, reps: 10 };
  return { name: match[1], sets: Number(match[2]), reps: Number(match[3]) };
}
