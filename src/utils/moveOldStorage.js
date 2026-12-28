import { GUEST_USER_ID } from "./demoData";

// Before accounts existed, everything was saved under these names without a
// user. Move it to the guest user once, so people keep their plan after the
// update. Data already saved as a guest is never overwritten.
export function moveOldStorage() {
  try {
    for (const name of ["profile", "plan", "checkins", "logs"]) {
      const oldKey = `apexlifts_${name}`;
      const newKey = `${oldKey}_${GUEST_USER_ID}`;
      const old = localStorage.getItem(oldKey);
      if (old === null || localStorage.getItem(newKey) !== null) continue;
      localStorage.setItem(newKey, old);
      localStorage.removeItem(oldKey);
    }
  } catch { /* storage unavailable */ }
}
