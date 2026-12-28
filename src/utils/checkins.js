import { supabase } from "../lib/supabaseClient";
import { DEMO_USER_ID, GUEST_USER_ID } from "./demoData";

const localKey = (userId) => `apexlifts_checkins_${userId || GUEST_USER_ID}`;

function isLocalUser(userId) {
  return !userId || userId === DEMO_USER_ID || userId === GUEST_USER_ID || !supabase;
}

function rowToEntry(row) {
  return {
    id: row.id,
    date: row.date,
    weightVal: Number(row.weight_val),
    unit: row.unit,
    actualChangeKg: Number(row.actual_change_kg),
    realTDEE: row.real_tdee,
    adjustedTarget: row.adjusted_target,
    tdeeDiff: row.tdee_diff,
  };
}

// Newest first. Throws when they couldn't be loaded.
export async function loadCheckins(userId) {
  if (isLocalUser(userId)) {
    try {
      const raw = localStorage.getItem(localKey(userId));
      return raw ? JSON.parse(raw).slice(0, 12) : [];
    } catch {
      return [];
    }
  }
  const { data, error } = await supabase
    .from("checkins")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(12);
  if (error) throw new Error(`loadCheckins: ${error.message}`);
  return data.map(rowToEntry);
}

// Returns true once saved.
export async function saveCheckin(userId, entry) {
  if (isLocalUser(userId)) {
    try {
      const existing = await loadCheckins(userId);
      const next = [{ id: `local-${Date.now()}`, ...entry }, ...existing].slice(0, 12);
      localStorage.setItem(localKey(userId), JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }
  const { error } = await supabase.from("checkins").insert({
    user_id: userId,
    date: entry.date,
    weight_val: entry.weightVal,
    unit: entry.unit,
    actual_change_kg: entry.actualChangeKg,
    real_tdee: entry.realTDEE,
    adjusted_target: entry.adjustedTarget,
    tdee_diff: entry.tdeeDiff,
  });
  if (error) console.error("saveCheckin:", error.message);
  return !error;
}
