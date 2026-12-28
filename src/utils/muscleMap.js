import { isSetDone, todayISO } from "./workoutLog";
import { getExerciseDemo } from "./exerciseDemos";

// Canonical muscle groups the anatomy figure knows how to highlight.
export const MUSCLES = [
  "chest", "back", "shoulders", "biceps", "triceps",
  "forearms", "abs", "quads", "hamstrings", "glutes", "calves",
];

export const MUSCLE_LABELS = {
  chest: "Chest", back: "Back", shoulders: "Shoulders",
  biceps: "Biceps", triceps: "Triceps", forearms: "Forearms",
  abs: "Abs", quads: "Quads", hamstrings: "Hamstrings",
  glutes: "Glutes", calves: "Calves",
};

// Exact matches for every exercise name used by the TrainingPlan templates
// (TrainingPlan.jsx) — names are already stripped of the "4×8" suffix by
// parseExercise() before they reach a log, so these are plain lift names.
const EXACT_MAP = {
  "bench press":              ["chest", "shoulders", "triceps"],
  "incline press":            ["chest", "shoulders", "triceps"],
  "incline dumbbell press":   ["chest", "shoulders", "triceps"],
  "cable fly":                ["chest"],
  "overhead press":           ["shoulders", "triceps"],
  "lateral raises":           ["shoulders"],
  "rear delt fly":            ["shoulders", "back"],
  "face pulls":               ["shoulders", "back"],
  "tricep pushdown":          ["triceps"],
  "skull crushers":           ["triceps"],
  "barbell row":              ["back", "biceps"],
  "lat pulldown":             ["back", "biceps"],
  "seated cable row":         ["back", "biceps"],
  "cable row":                ["back", "biceps"],
  "chest-supported row":      ["back", "biceps"],
  "weighted pull-ups":        ["back", "biceps"],
  "barbell curl":             ["biceps"],
  "dumbbell curl":            ["biceps"],
  "incline curl":             ["biceps"],
  "hammer curl":              ["biceps", "forearms"],
  "squat":                    ["quads", "glutes"],
  "hack squat":               ["quads", "glutes"],
  "leg press":                ["quads", "glutes"],
  "leg extension":            ["quads"],
  "romanian deadlift":        ["hamstrings", "glutes", "back"],
  "leg curl":                 ["hamstrings"],
  "walking lunges":           ["quads", "glutes", "hamstrings"],
  "step-ups":                 ["quads", "glutes"],
  "calf raises":              ["calves"],
};

// Fallback keyword rules for free-text exercises added via "+ Add exercise" —
// exclusive rules return immediately (they'd otherwise also trip the generic
// "curl"/"extension" rules below them); the rest accumulate as a union so a
// compound name like "incline bench press" still picks up every hit muscle.
const EXCLUSIVE_RULES = [
  { re: /leg\s*curl|hamstring\s*curl|nordic\s*curl/, muscles: ["hamstrings"] },
  { re: /leg\s*extension/,                           muscles: ["quads"] },
];

const UNION_RULES = [
  { re: /calf|calves/,                                        muscles: ["calves"] },
  { re: /deadlift/,                                            muscles: ["hamstrings", "glutes", "back"] },
  { re: /squat|lunge|step[\s-]?up/,                            muscles: ["quads", "glutes"] },
  { re: /hip\s*thrust|glute\s*bridge|glute/,                   muscles: ["glutes"] },
  { re: /bench|chest|pec|\bfly\b/,                             muscles: ["chest"] },
  { re: /overhead|shoulder|delt|arnold|\bpress\b/,             muscles: ["shoulders"] },
  { re: /\brow\b|pulldown|pull-?up|chin-?up|\blat\b/,          muscles: ["back", "biceps"] },
  { re: /curl/,                                                muscles: ["biceps"] },
  { re: /tricep|pushdown|skull\s*crusher|\bdip\b|kickback/,    muscles: ["triceps"] },
  { re: /forearm|wrist|grip/,                                  muscles: ["forearms"] },
  { re: /\babs?\b|crunch|plank|core|sit[\s-]?up/,              muscles: ["abs"] },
];

// The demos name muscles in more detail than the figure shows. Ones it can't
// show, such as hip flexors, are left out.
const DEMO_MUSCLES = {
  "Chest": "chest",
  "Lats": "back", "Upper Back": "back", "Lower Back": "back", "Traps": "back",
  "Front Delts": "shoulders", "Side Delts": "shoulders", "Rear Delts": "shoulders",
  "Biceps": "biceps", "Triceps": "triceps", "Forearms": "forearms",
  "Core": "abs", "Obliques": "abs",
  "Quads": "quads", "Hamstrings": "hamstrings", "Glutes": "glutes", "Abductors": "glutes", "Calves": "calves",
};

// Muscles a demo works at least half as hard as its main one, hardest first.
function musclesFromDemo(demo) {
  const worked = demo.muscles.filter(([, share]) => share >= 0.5).sort((a, b) => b[1] - a[1]);
  return [...new Set(worked.map(([muscle]) => DEMO_MUSCLES[muscle]).filter(Boolean))];
}

function normalize(name) {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

// Returns the list of muscle keys an exercise name trains — exact template
// match first, then the exercise's demo, then keywords for free-text entries.
export function getMusclesForExercise(name) {
  const norm = normalize(name);
  if (EXACT_MAP[norm]) return EXACT_MAP[norm];

  const demo = getExerciseDemo(name);
  const fromDemo = demo ? musclesFromDemo(demo) : [];
  if (fromDemo.length > 0) return fromDemo;

  for (const rule of EXCLUSIVE_RULES) {
    if (rule.re.test(norm)) return rule.muscles;
  }

  const hit = new Set();
  for (const rule of UNION_RULES) {
    if (rule.re.test(norm)) rule.muscles.forEach((m) => hit.add(m));
  }
  return [...hit];
}

// Adds up sets per muscle from [{ name, sets }], where sets is a number.
// The first muscle listed for an exercise is its main one and gets the full
// set. Helper muscles get half, so bench press doesn't count as triceps work
// as much as pushdowns do.
export function getMuscleSets(exercises) {
  const totals = Object.fromEntries(MUSCLES.map((m) => [m, 0]));
  for (const { name, sets } of exercises) {
    getMusclesForExercise(name).forEach((muscle, i) => {
      totals[muscle] += i === 0 ? sets : sets / 2;
    });
  }
  return totals;
}

// Logged exercises -> [{ name, sets }], counting completed sets only.
export function countDoneSets(exercises) {
  return (exercises || []).map((ex) => ({
    name: ex.name,
    sets: (ex.sets || []).filter(isSetDone).length,
  }));
}

// Logs from the six days before `iso`. With today added, that's 7 days.
export function logsFromPastWeek(logs, iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const start = todayISO(new Date(y, m - 1, d - 6));
  return logs.filter((log) => log.date >= start && log.date < iso);
}

export function exercisesFromPastWeek(logs, iso) {
  return logsFromPastWeek(logs, iso).flatMap((log) => log.exercises || []);
}

// Sets needed for the medium and strong shades. Around 10 weekly sets per
// muscle is a common target for growth, so that's where a week turns strong.
export const SHADE_STEPS = { day: [3, 6], week: [5, 10] };

// Buckets a set total into the shade the figure uses (0 = not trained).
export function tierForSets(sets, [medium, strong]) {
  if (sets <= 0) return 0;
  if (sets < medium) return 1;
  if (sets < strong) return 2;
  return 3;
}
