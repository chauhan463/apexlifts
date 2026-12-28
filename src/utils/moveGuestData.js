import { GUEST_USER_ID } from "./demoData";
import { saveProfile, isAccountEmpty } from "./profile";
import { savePlan } from "./trainingPlan";
import { saveWorkoutLog } from "./workoutLog";
import { saveCheckin } from "./checkins";
import { saveFood } from "./nutrition";

const key = (name) => `apexlifts_${name}_${GUEST_USER_ID}`;

function read(name) {
  try { return JSON.parse(localStorage.getItem(key(name))); } catch { return null; }
}

// Saves a guest list one entry at a time, dropping each from the device only
// once it's in the account. Returns false if one couldn't be saved.
async function moveList(name, save) {
  const list = read(name) || [];
  while (list.length > 0) {
    if (!(await save(list.at(-1)))) return false; // lists are newest first, so start with the oldest
    list.pop();
    localStorage.setItem(key(name), JSON.stringify(list));
  }
  localStorage.removeItem(key(name));
  return true;
}

async function move(userId) {
  const profile = read("profile");
  if (!profile || !(await isAccountEmpty(userId))) return null;

  let ok = await moveList("logs", (log) => saveWorkoutLog(userId, { ...log, loggedAt: log.loggedAt || Date.now() }));
  ok = (await moveList("checkins", (checkin) => saveCheckin(userId, checkin))) && ok;

  ok = (await moveList("nutrition", (entry) => saveFood(userId, [entry]))) && ok;

  const plan = read("plan");
  if (plan) {
    if (await savePlan(userId, plan)) localStorage.removeItem(key("plan"));
    else ok = false;
  }

  // Last, because an account with a profile is never moved into again. Until
  // this is saved, the next visit picks up whatever is left.
  if (ok && (await saveProfile(userId, profile))) localStorage.removeItem(key("profile"));
  else ok = false;

  return { profile, ok };
}

let moving = null; // so a second call joins the first instead of saving twice

// Moves everything saved on this device as a guest into a new, empty account.
// Resolves to { profile, ok }, or null when there is nothing to move.
export function moveGuestData(userId) {
  moving ??= move(userId).finally(() => { moving = null; });
  return moving;
}
