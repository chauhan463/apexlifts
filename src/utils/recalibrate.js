import { applyCalorieLimit, getBMR, getGoalOffset, toKg } from "./calculations";

export const MIN_DAYS = 7;       // shorter gaps are mostly water weight
export const MAX_STEP = 250;     // most kcal one check-in may move maintenance by
const KCAL_PER_KG = 7700;
const MAX_ACTIVITY = 2.5;        // times resting burn, more than almost anyone sustains

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export const dateLabel = (date) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const midnight = (date) => new Date(date).setHours(0, 0, 0, 0);

// The last weigh-in: { kg, days }. Applying a check-in stores its weight and date in the
// profile. Older versions stored only the date, so a check-in from that day wins.
export function getLastWeighIn(form, savedAt, history, now = Date.now()) {
  const last = history[0]?.date === dateLabel(savedAt) ? history[0] : null;
  return {
    kg: last ? toKg(last.weightVal, last.unit) : toKg(form.weightVal, form.weightUnit),
    days: Math.max(0, Math.round((midnight(now) - midnight(savedAt)) / 86400000)),
  };
}

// More than 5 kg, or 1.5 kg a week over longer gaps, is probably a typo.
export function isUnlikelyChange(changeKg, days) {
  return Math.abs(changeKg) > Math.max(5, (days / 7) * 1.5);
}

// Works out what someone really burns from their weight change since the last
// weigh-in, then moves their numbers towards it by at most MAX_STEP.
export function recalibrate(form, results, newKg, { kg, days }) {
  const { tdee, targetCals } = results;
  const actualChangeKg = newKg - kg;
  const realOffset = Math.round((actualChangeKg * KCAL_PER_KG) / days); // kcal/day, minus = deficit
  const realTDEE = targetCals - realOffset;
  const stepped = tdee + clamp(realTDEE - tdee, -MAX_STEP, MAX_STEP);
  // Odd weigh-ins in a row mustn't add up to something no body does.
  const { bmr } = getBMR(form);
  const newTDEE = Math.round(clamp(stepped, bmr, bmr * MAX_ACTIVITY));
  const nextForm = { ...form, weightVal: String(newKg), weightUnit: "kg" }; // limits depend on weight
  const updated = applyCalorieLimit(nextForm, {
    ...results, wKg: newKg, tdee: newTDEE, targetCals: newTDEE + getGoalOffset(nextForm, newTDEE),
  });
  return {
    days,
    oldTDEE: tdee,
    oldTarget: targetCals,
    expectedChangeKg: ((targetCals - tdee) * days) / KCAL_PER_KG,
    actualChangeKg,
    realOffset,
    realTDEE,
    tdeeDiff: realTDEE - tdee,
    capped: stepped !== realTDEE,
    updated,
  };
}
