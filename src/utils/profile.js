import { supabase } from "../lib/supabaseClient";
import { DEMO_USER_ID, GUEST_USER_ID } from "./demoData";

const localKey = (userId) => `apexlifts_profile_${userId || GUEST_USER_ID}`;

function isLocalUser(userId) {
  return !userId || userId === DEMO_USER_ID || userId === GUEST_USER_ID || !supabase;
}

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
  if (error) { console.error("loadProfile:", error.message); return null; }
  if (!data) return null;
  return { form: data.form, results: data.results, savedAt: new Date(data.saved_at).getTime() };
}

export async function saveProfile(userId, profile) {
  if (isLocalUser(userId)) {
    try {
      localStorage.setItem(localKey(userId), JSON.stringify(profile));
    } catch { /* storage unavailable */ }
    return;
  }
  const { error } = await supabase.from("profiles").upsert({
    user_id: userId,
    form: profile.form,
    results: profile.results,
    saved_at: new Date(profile.savedAt).toISOString(),
  });
  if (error) console.error("saveProfile:", error.message);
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
