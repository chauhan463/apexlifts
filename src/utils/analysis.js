import { MUSCLES, countDoneSets, getMusclesForExercise, getMuscleSets } from "./muscleMap";
import { getBests, getVolume } from "./strength";

const DAY = 86400000;
// Days as whole numbers, so daylight saving changes can't shift them.
const toDay = (iso) => Date.parse(`${iso}T00:00:00Z`) / DAY;
const fromDay = (day) => new Date(day * DAY).toISOString().slice(0, 10);

const setsIn = (log) => countDoneSets(log.exercises).reduce((n, ex) => n + ex.sets, 0);

function summarise(logs) {
  return {
    workouts: logs.length,
    sets: logs.reduce((n, log) => n + setsIn(log), 0),
    volume: getVolume(logs.flatMap((log) => log.exercises)),
  };
}

// First and latest best set for each exercise trained on two or more days, most trained first.
function getStrengthChanges(logs) {
  const byName = new Map();
  for (const log of [...logs].reverse()) { // oldest first
    for (const ex of log.exercises) {
      const key = ex.name.trim().toLowerCase();
      if (!byName.has(key)) byName.set(key, { name: ex.name, days: [] });
      const best = getBests(ex.name, ex.sets);
      if (best) byName.get(key).days.push(best);
    }
  }
  return [...byName.values()]
    .filter(({ days }) => days.length > 1)
    .map(({ name, days }) => {
      const [from, to] = [days[0], days.at(-1)];
      const weighted = from.weight > 0 && to.weight > 0;
      return {
        name,
        days: days.length,
        weighted,
        from,
        to,
        change: weighted ? to.weight - from.weight : from.weight || to.weight ? 0 : to.reps - from.reps,
      };
    })
    .sort((a, b) => b.days - a.days);
}

// Everything the Progress dashboard shows for the `days` up to and including `iso`.
// `logs` is the whole history, newest first.
export function analyseWorkouts(logs, iso, days) {
  const end = toDay(iso);
  const start = end - days + 1;
  const within = (from, to) => logs.filter((log) => toDay(log.date) >= from && toDay(log.date) <= to);
  const current = within(start, end);
  const previous = within(start - days, start - 1);

  // Someone who started 10 days ago is averaged over 10 days, not 30.
  const firstDay = logs.length ? toDay(logs.at(-1).date) : end;
  const weeks = Math.max(7, Math.min(days, end - firstDay + 1)) / 7;

  // One bar a day, or one a week for long periods.
  const size = days > 31 ? 7 : 1;
  const bars = Array.from({ length: Math.ceil(days / size) }, (_, i) => {
    const to = end - (Math.ceil(days / size) - 1 - i) * size;
    const from = Math.max(start, to - size + 1);
    const inBar = within(from, to);
    return { from: fromDay(from), to: fromDay(to), sets: summarise(inBar).sets, names: inBar.map((log) => log.sessionName) };
  });

  const done = countDoneSets(current.flatMap((log) => log.exercises)).filter((ex) => ex.sets > 0);
  const totals = getMuscleSets(done);
  const muscles = MUSCLES.map((muscle) => {
    const exercises = new Map();
    for (const { name, sets } of done) {
      const place = getMusclesForExercise(name).indexOf(muscle);
      if (place >= 0) exercises.set(name, (exercises.get(name) ?? 0) + (place === 0 ? sets : sets / 2));
    }
    return {
      muscle,
      sets: totals[muscle],
      perWeek: totals[muscle] / weeks,
      exercises: [...exercises].map(([name, sets]) => ({ name, sets })).sort((a, b) => b.sets - a.sets),
    };
  }).sort((a, b) => b.sets - a.sets);

  return {
    ...summarise(current),
    // Only a fair comparison if they were already logging for all of that period.
    previous: previous.length && firstDay <= start - days ? summarise(previous) : null,
    perWeek: current.length / weeks,
    barSize: size,
    bars,
    muscles,
    strength: getStrengthChanges(current),
  };
}
