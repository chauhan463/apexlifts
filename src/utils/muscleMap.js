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

function normalize(name) {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

// Returns the list of muscle keys an exercise name trains — exact template
// match first, then keyword fallback for custom/free-text entries.
export function getMusclesForExercise(name) {
  const norm = normalize(name);
  if (EXACT_MAP[norm]) return EXACT_MAP[norm];

  for (const rule of EXCLUSIVE_RULES) {
    if (rule.re.test(norm)) return rule.muscles;
  }

  const hit = new Set();
  for (const rule of UNION_RULES) {
    if (rule.re.test(norm)) rule.muscles.forEach((m) => hit.add(m));
  }
  return [...hit];
}

// Tally how many distinct exercises train each muscle — one vote per
// exercise, not per set, so a 5×5 squat doesn't outweigh variety.
export function getMuscleHitCounts(exerciseNames) {
  const counts = Object.fromEntries(MUSCLES.map((m) => [m, 0]));
  for (const name of exerciseNames) {
    for (const muscle of getMusclesForExercise(name)) {
      counts[muscle] = (counts[muscle] ?? 0) + 1;
    }
  }
  return counts;
}

// Buckets a raw hit count into a highlight tier the figure can color.
export function tierForCount(count) {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  return 3;
}
