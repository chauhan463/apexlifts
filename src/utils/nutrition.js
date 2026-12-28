import { supabase } from "../lib/supabaseClient";
import { DEMO_USER_ID, GUEST_USER_ID } from "./demoData";

const localKey = (userId) => `apexlifts_nutrition_${userId || GUEST_USER_ID}`;
const MAX_LOCAL = 3000; // about a year and a half of entries

function isLocalUser(userId) {
  return !userId || userId === DEMO_USER_ID || userId === GUEST_USER_ID || !supabase;
}

function readLocal(userId) {
  try { return JSON.parse(localStorage.getItem(localKey(userId))) ?? []; } catch { return []; }
}

function writeLocal(userId, entries) {
  try {
    localStorage.setItem(localKey(userId), JSON.stringify(entries.slice(0, MAX_LOCAL)));
    return true;
  } catch {
    return false;
  }
}

const COLUMNS = "id, date, name, amount, kcal, protein, carbs, fat, source, logged_at";

const fromRow = (row) => ({
  id: row.id, date: row.date, name: row.name, amount: row.amount, source: row.source,
  kcal: Number(row.kcal), protein: Number(row.protein), carbs: Number(row.carbs), fat: Number(row.fat),
  loggedAt: new Date(row.logged_at).getTime(),
});

const toRow = (userId, entry) => ({
  id: entry.id, user_id: userId, date: entry.date, name: entry.name, amount: entry.amount, source: entry.source,
  kcal: entry.kcal, protein: entry.protein, carbs: entry.carbs, fat: entry.fat,
  logged_at: new Date(entry.loggedAt).toISOString(),
});

// One day's food, oldest first. Throws when it couldn't be loaded.
export async function loadFood(userId, iso) {
  if (isLocalUser(userId)) return readLocal(userId).filter((e) => e.date === iso).reverse();
  const { data, error } = await supabase
    .from("nutrition_logs").select(COLUMNS).eq("user_id", userId).eq("date", iso).order("logged_at");
  if (error) throw new Error(`loadFood: ${error.message}`);
  return data.map(fromRow);
}

// Adds entries, or puts deleted ones back. Entries keep their id, so trying again
// after a failure can't add them twice. Returns true once saved.
export async function saveFood(userId, entries) {
  if (entries.length === 0) return true;
  if (isLocalUser(userId)) {
    const ids = new Set(entries.map((e) => e.id));
    const all = [...entries, ...readLocal(userId).filter((e) => !ids.has(e.id))].sort((a, b) => b.loggedAt - a.loggedAt);
    return writeLocal(userId, all);
  }
  const { error } = await supabase.from("nutrition_logs").upsert(entries.map((e) => toRow(userId, e)));
  if (error) console.error("saveFood:", error.message);
  return !error;
}

export async function deleteFood(userId, ids) {
  if (ids.length === 0) return true;
  if (isLocalUser(userId)) return writeLocal(userId, readLocal(userId).filter((e) => !ids.includes(e.id)));
  const { error } = await supabase.from("nutrition_logs").delete().eq("user_id", userId).in("id", ids);
  if (error) console.error("deleteFood:", error.message);
  return !error;
}
