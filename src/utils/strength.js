// Records, estimated 1RM, and next-weight suggestions, worked out from logged sets.
// All weights passed in are already in the user's current unit.

// Added weight on these lifts leaves out body weight, so a 1RM would be wrong.
const BODYWEIGHT_LIFT = /pull-?\s?ups?|chin-?\s?ups?|push-?\s?ups?|\bdips?\b/i;

// Formulas drift badly on long sets, so only sets up to this length count.
const MAX_REPS_FOR_1RM = 12;

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const roundHalf = (n) => Math.round(n * 2) / 2;

export const formatNumber = (n) => Number(n).toLocaleString("en-GB", { maximumFractionDigits: 1 });

// Epley formula, rounded to 0.5. Returns 0 when an estimate wouldn't mean much.
export function estimate1RM(name, weight, reps) {
  const w = Number(weight);
  const r = Number(reps);
  if (!(w > 0) || !(r > 0) || r > MAX_REPS_FOR_1RM || BODYWEIGHT_LIFT.test(name)) return 0;
  return roundHalf(r === 1 ? w : w * (1 + r / 30));
}

// Best heaviest weight (and its reps), estimated 1RM, and no-weight reps.
// Returns null when no set has any reps.
export function getBests(name, sets) {
  const best = { weight: 0, weightReps: 0, oneRM: 0, reps: 0 };
  for (const s of sets) {
    const w = Number(s.weight) || 0;
    const r = Number(s.reps) || 0;
    if (r <= 0) continue;
    if (w > best.weight || (w > 0 && w === best.weight && r > best.weightReps)) {
      best.weight = w;
      best.weightReps = r;
    }
    if (w <= 0) best.reps = Math.max(best.reps, r);
    best.oneRM = Math.max(best.oneRM, estimate1RM(name, w, r));
  }
  return best.weight || best.reps ? best : null;
}

// Every set logged for an exercise before a given day.
export function setsBefore(logs, name, iso) {
  return logs
    .filter((log) => log.date < iso)
    .flatMap((log) => log.exercises)
    .filter((ex) => sameName(ex.name, name))
    .flatMap((ex) => ex.sets);
}

// Records today's sets have beaten. The first time you log a lift only sets
// the starting point, so it never counts as a record.
export function findNewRecords(before, now, unit) {
  if (!before || !now) return [];
  const records = [];
  const add = (label, value, old, suffix) =>
    records.push(`${label}: ${formatNumber(value)} ${suffix} (was ${formatNumber(old)})`);

  if (before.weight > 0 && now.weight > before.weight) add("Heaviest weight", now.weight, before.weight, unit);
  if (before.oneRM > 0 && now.oneRM > before.oneRM) add("Estimated 1RM", now.oneRM, before.oneRM, unit);
  if (!records.length && before.weight > 0 && now.weight === before.weight && now.weightReps > before.weightReps) {
    add(`Reps at ${formatNumber(now.weight)} ${unit}`, now.weightReps, before.weightReps, "reps");
  }
  if (before.weight === 0 && now.weight === 0 && now.reps > before.reps) add("Most reps", now.reps, before.reps, "reps");
  return records;
}

// All-time bests per exercise, most recently trained first (logs are newest first).
export function getAllRecords(logs) {
  const byName = new Map();
  for (const log of logs) {
    for (const ex of log.exercises) {
      const key = ex.name.trim().toLowerCase();
      if (!byName.has(key)) byName.set(key, { name: ex.name, sets: [] });
      byName.get(key).sets.push(...ex.sets);
    }
  }
  return [...byName.values()]
    .map(({ name, sets }) => ({ name, best: getBests(name, sets) }))
    .filter((r) => r.best);
}

const STEP = { kg: { small: 1, normal: 2.5, lightBelow: 20 }, lbs: { small: 2.5, normal: 5, lightBelow: 45 } };
const LONG_BREAK_DAYS = 21;

// Next weight for a planned exercise: go up once every planned set hit its
// target reps, otherwise repeat. Returns { weight, reason } or null.
export function suggestWeight({ lastLog, targetSets, targetReps, unit, iso }) {
  const sets = lastLog?.sets ?? [];
  const top = Math.max(0, ...sets.map((s) => Number(s.weight) || 0));
  if (!top) return null;

  const daysAgo = Math.round((Date.parse(iso) - Date.parse(lastLog.iso)) / 86400000);
  if (daysAgo > LONG_BREAK_DAYS) {
    return { weight: top, reason: `It's been ${daysAgo} days, so start with the same weight.` };
  }
  if (sets.filter((s) => Number(s.reps) >= targetReps).length < targetSets) {
    return { weight: top, reason: `Get all ${targetSets}×${targetReps} at this weight before going up.` };
  }
  const step = STEP[unit] ?? STEP.kg;
  return {
    weight: top + (top < step.lightBelow ? step.small : step.normal),
    reason: `You hit all ${targetSets}×${targetReps} last time.`,
  };
}

// Total weight moved: weight × reps across the sets.
export function getVolume(exercises) {
  return exercises
    .flatMap((ex) => ex.sets)
    .reduce((sum, s) => sum + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0);
}

// Heavier, lower-rep sets need longer to recover from.
export function restSecondsFor(reps) {
  if (reps <= 6) return 180;
  if (reps <= 10) return 120;
  return 90;
}
