import { applyCalorieLimit, getBMR, getGoalOffset, toKg } from "./calculations";

export const MIN_DAYS = 7;       // shorter gaps are mostly water weight
export const MAX_STEP = 250;     // most kcal one check-in may move maintenance by
const KCAL_PER_KG = 7700;
const MAX_ACTIVITY = 2.5;        // times resting burn, more than almost anyone sustains

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export const dateLabel = (date) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const midnight = (date) => new Date(date).setHours(0, 0, 0, 0);

export const daysSince = (date, now = Date.now()) => Math.max(0, Math.round((midnight(now) - midnight(date)) / 86400000));

// The last weigh-in: { kg, days }. Applying a check-in stores its weight and date in the
// profile. Older versions stored only the date, so a check-in from that day wins.
export function getLastWeighIn(form, savedAt, history, now = Date.now()) {
  const last = history[0]?.date === dateLabel(savedAt) ? history[0] : null;
  return {
    kg: last ? toKg(last.weightVal, last.unit) : toKg(form.weightVal, form.weightUnit),
    days: daysSince(savedAt, now),
  };
}

// More than 5 kg, or 1.5 kg a week over longer gaps, is probably a typo.
export function isUnlikelyChange(changeKg, days) {
  return Math.abs(changeKg) > Math.max(5, (days / 7) * 1.5);
}

const STALL_DAYS = 14;
const STALL_MAX_DAYS = 42; // older weigh-ins say little about now

// The date someone's weight stopped moving towards their goal, or null. It needs two
// weigh-ins at least two weeks apart, with under a third of the change their target should give.
export function findStall(form, results, last, history, now = Date.now()) {
  const offset = results.targetCals - results.tdee;
  if (offset === 0 || !["Lose fat", "Build muscle"].includes(form.goal)) return null;
  for (const entry of history) {
    const then = Date.parse(entry.date.replace("Sept", "Sep")); // some browsers write "Sept"
    const days = daysSince(then, now) - last.days;
    if (!(days >= STALL_DAYS)) continue;
    if (days > STALL_MAX_DAYS) return null;
    const moved = (last.kg - toKg(entry.weightVal, entry.unit)) * Math.sign(offset);
    return moved < (Math.abs(offset) * days) / KCAL_PER_KG / 3 ? entry.date : null;
  }
  return null;
}

// What a check-in found, in words.
export function explainCheckIn({ tdeeDiff, capped, updated }) {
  return [
    tdeeDiff === 0
      ? "Our estimate was right, so nothing needs to change."
      : `Your weight suggests you burn ${Math.abs(tdeeDiff).toLocaleString()} kcal ${tdeeDiff < 0 ? "less" : "more"} a day than we thought.`,
    capped && `One weigh-in can be off, so we change your numbers by at most ${MAX_STEP} kcal at a time.`,
    updated.calorieLimit === "underweight" && "You're below the healthy weight range for your height, so this holds your weight.",
    updated.calorieLimit === "minimum" && "We've stopped at your lowest safe target.",
  ].filter(Boolean).join(" ");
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
