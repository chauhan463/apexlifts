import { supabase } from "../lib/supabaseClient";
import { DEMO_USER_ID, GUEST_USER_ID } from "./demoData";

const localKey = (userId) => `apexlifts_profile_${userId || GUEST_USER_ID}`;

function isLocalUser(userId) {
  return !userId || userId === DEMO_USER_ID || userId === GUEST_USER_ID || !supabase;
}

// Null when nothing is saved. Throws when that couldn't be checked.
export async function loadProfile(userId) {
  if (isLocalUser(userId)) {
    try {
      const raw = localStorage.getItem(localKey(userId));
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`loadProfile: ${error.message}`);
  if (!data) return null;
  return { form: data.form, results: data.results, savedAt: new Date(data.saved_at).getTime() };
}

// True only when the account definitely has no profile, not when the check failed.
export async function isAccountEmpty(userId) {
  const { data, error } = await supabase.from("profiles").select("user_id").eq("user_id", userId).maybeSingle();
  return !error && !data;
}

// Returns true once saved.
export async function saveProfile(userId, profile) {
  if (isLocalUser(userId)) {
    try {
      localStorage.setItem(localKey(userId), JSON.stringify(profile));
      return true;
    } catch {
      return false;
    }
  }
  const { error } = await supabase.from("profiles").upsert({
    user_id: userId,
    form: profile.form,
    results: profile.results,
    saved_at: new Date(profile.savedAt).toISOString(),
  });
  if (error) console.error("saveProfile:", error.message);
  return !error;
}

export async function deleteProfile(userId) {
  if (isLocalUser(userId)) {
    try {
      localStorage.removeItem(localKey(userId));
    } catch { /* storage unavailable */ }
    return;
  }
  const { error } = await supabase.from("profiles").delete().eq("user_id", userId);
  if (error) console.error("deleteProfile:", error.message);
}
