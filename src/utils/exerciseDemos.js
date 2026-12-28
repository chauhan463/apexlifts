import EXTRA_DEMOS from "./extraDemos.json";

// 3D demos for the exercises in the training plans. extraDemos.json has the ones people
// can add themselves, in the same shape. Clips live in public/exercise-demos
// and come from github.com/cihataykas/talktofit-3d-exercises (MIT).
// muscles: [name, share], in the order the clip stores them; 1 is the hardest worked.
// mistakes: [form id in the clip, body region to mark, label].
const DEMOS = {
  "barbell-bench-press": {
    title: "Barbell Bench Press",
    muscles: [["Chest",1],["Front Delts",0.6],["Triceps",0.6]],
    mistakes: [["flare","elbows","Elbows flare out"],["half","chest","Only half of the way down"],["hips","hips","Hips come off the bench"]],
  },
  "barbell-incline-bench-press": {
    title: "Barbell Incline Bench Press",
    muscles: [["Chest",0.9],["Front Delts",0.8],["Triceps",0.6]],
    mistakes: [["flare","elbows","Elbows flare out"],["half","chest","Only half of the way down"]],
  },
  "dumbbell-incline-bench-press": {
    title: "Dumbbell Incline Bench Press",
    muscles: [["Chest",0.9],["Front Delts",0.8],["Triceps",0.6]],
    mistakes: [["flare","elbows","Elbows flare out"],["half","chest","Only half of the way down"]],
  },
  "cable-pec-fly": {
    title: "Cable Pec Fly",
    muscles: [["Chest",1],["Front Delts",0.5]],
    mistakes: [["bent","elbows","Elbows bend into a press"],["slouch","back","Upper back slouches"],["tempo","torso","Rushing the reps"]],
  },
  "barbell-overhead-press": {
    title: "Barbell Overhead Press",
    muscles: [["Front Delts",1],["Side Delts",0.7],["Triceps",0.7],["Traps",0.3]],
    mistakes: [["arch","back","Lower back arches"],["half","elbows","Arms stop short"],["front","arms","Weight drifts forward"]],
  },
  "dumbbell-lateral-raise": {
    title: "Dumbbell Lateral Raise",
    muscles: [["Side Delts",1],["Front Delts",0.4],["Traps",0.4]],
    mistakes: [["swing","back","Body swings to help"],["high","shoulders","Arms go too high"],["bent","elbows","Elbows bend too much"]],
  },
  "dumbbell-rear-delt-fly": {
    title: "Dumbbell Rear Delt Fly",
    muscles: [["Rear Delts",1],["Upper Back",0.7],["Traps",0.4],["Side Delts",0.4]],
    mistakes: [["bent","elbows","Elbows bend into a row"],["swing","back","Chest swings up"],["shrug","shoulders","Shoulders creep up to the ears"]],
  },
  "cable-rope-face-pulls": {
    title: "Cable Rope Face Pulls",
    muscles: [["Rear Delts",1],["Upper Back",0.8],["Traps",0.7],["Biceps",0.3]],
    mistakes: [["low","elbows","Elbows drop"],["swing","back","Leaning back to pull"],["shrug","shoulders","Shoulders creep up to the ears"]],
  },
  "cable-bar-pushdown": {
    title: "Cable Bar Pushdown",
    muscles: [["Triceps",1],["Forearms",0.25]],
    mistakes: [["drift","elbows","Elbows drift forward"],["lean","torso","Leaning on the weight"],["half","elbows","Arms do not straighten"]],
  },
  "ez-bar-skullcrusher": {
    title: "EZ Bar Skullcrusher",
    muscles: [["Triceps",1]],
    mistakes: [["wide","elbows","Elbows spread apart"],["half","elbows","Only half of the way"],["hips","hips","Hips come off the bench"]],
  },
  "barbell-bent-over-row": {
    title: "Barbell Bent Over Row",
    muscles: [["Upper Back",1],["Lats",0.9],["Rear Delts",0.6],["Biceps",0.6],["Traps",0.5],["Lower Back",0.4]],
    mistakes: [["back","back","Back rounds"],["swing","back","Body jerks up"],["half","elbows","Elbows stop too early"]],
  },
  "lat-pulldown": {
    title: "Lat Pulldown",
    muscles: [["Lats",1],["Upper Back",0.7],["Biceps",0.6],["Rear Delts",0.4],["Forearms",0.4],["Traps",0.3]],
    mistakes: [["swing","back","Leaning far back"],["half","elbows","Bar stops too high"],["shrug","shoulders","Shoulders creep up to the ears"]],
  },
  "machine-seated-cable-row": {
    title: "Machine Seated Cable Row",
    muscles: [["Upper Back",1],["Lats",0.9],["Rear Delts",0.6],["Biceps",0.6],["Traps",0.5],["Lower Back",0.4]],
    mistakes: [["swing","back","Leaning far back"],["slouch","back","Upper back slouches"],["shrug","shoulders","Shoulders creep up to the ears"]],
  },
  "chest-supported-dumbbell-row": {
    title: "Chest-Supported Dumbbell Row",
    muscles: [["Upper Back",1],["Lats",0.9],["Rear Delts",0.6],["Biceps",0.6],["Traps",0.5],["Lower Back",0.4]],
    mistakes: [["half","elbows","Elbows stop too early"],["neck","neck","Head is thrown back"],["shrug","shoulders","Shoulders creep up to the ears"]],
  },
  "weighted-pull-ups": {
    title: "Weighted Pull Ups",
    muscles: [["Lats",1],["Upper Back",0.8],["Biceps",0.7],["Rear Delts",0.4],["Forearms",0.5],["Traps",0.3]],
    mistakes: [["half","elbows","Chin stays below the bar"],["neck","neck","Chin reaches for the bar"],["tempo","torso","Rushing the reps"]],
  },
  "barbell-curl": {
    title: "Barbell Curl",
    muscles: [["Biceps",1],["Forearms",0.5]],
    mistakes: [["swing","back","Body swings to help"],["drift","elbows","Elbows drift forward"],["wrists","wrists","Wrists bend back"]],
  },
  "dumbbell-curl": {
    title: "Dumbbell Curl",
    muscles: [["Biceps",1],["Forearms",0.5]],
    mistakes: [["swing","back","Body swings to help"],["drift","elbows","Elbows drift forward"],["wrists","wrists","Wrists bend back"]],
  },
  "dumbbell-incline-curl": {
    title: "Dumbbell Incline Curl",
    muscles: [["Biceps",1],["Forearms",0.5]],
    mistakes: [["half","elbows","Only half of the way"],["drift","elbows","Elbows drift forward"],["wrists","wrists","Wrists bend back"]],
  },
  "dumbbell-hammer-curl": {
    title: "Dumbbell Hammer Curl",
    muscles: [["Biceps",0.9],["Forearms",0.8]],
    mistakes: [["swing","back","Body swings to help"],["drift","elbows","Elbows drift forward"],["wrists","wrists","Wrists bend back"]],
  },
  "barbell-squat": {
    title: "Barbell Squat",
    muscles: [["Quads",1],["Glutes",0.9],["Adductors",0.5],["Lower Back",0.4],["Hamstrings",0.35]],
    mistakes: [["knees","knees","Knees cave in"],["lean","torso","Chest falls forward"],["half","hips","Squat is too shallow"]],
  },
  "machine-hack-squat": {
    title: "Machine Hack Squat",
    muscles: [["Quads",1],["Glutes",0.75],["Adductors",0.35]],
    mistakes: [["knees","knees","Knees cave in"],["half","hips","Not deep enough"],["tempo","torso","Rushing the reps"]],
  },
  "machine-leg-press": {
    title: "Machine Leg Press",
    muscles: [["Quads",1],["Glutes",0.8],["Adductors",0.4],["Hamstrings",0.35]],
    mistakes: [["knees","knees","Knees cave in"],["half","knees","Only half of the way down"]],
  },
  "machine-leg-extension": {
    title: "Machine Leg Extension",
    muscles: [["Quads",1]],
    mistakes: [["half","knees","Knees do not straighten"],["lift","back","Back leaves the pad"],["tempo","torso","Rushing the reps"]],
  },
  "barbell-romanian-deadlift": {
    title: "Barbell Romanian Deadlift",
    muscles: [["Hamstrings",1],["Glutes",0.9],["Lower Back",0.65],["Adductors",0.4],["Forearms",0.35],["Upper Back",0.3]],
    mistakes: [["back","back","Back rounds"],["squat","knees","Squatting instead of hinging"],["over","back","Leaning back at the top"]],
  },
  "lying-leg-curl": {
    title: "Lying Leg Curl",
    muscles: [["Hamstrings",1],["Calves",0.35],["Glutes",0.3]],
    mistakes: [["half","knees","Only half of the way"],["lift","hips","Hips lift to help"],["tempo","torso","Rushing the reps"]],
  },
  "dumbbell-walking-lunges": {
    title: "Dumbbell Walking Lunges",
    muscles: [["Quads",1],["Glutes",0.9],["Hamstrings",0.45],["Adductors",0.4],["Calves",0.3],["Forearms",0.3]],
    mistakes: [["knees","knees","Knees cave in"],["lean","torso","Torso tips over the front leg"],["slouch","back","Upper back slouches"]],
  },
  "dumbbell-step-up-low": {
    title: "Dumbbell Step-Up (Low)",
    muscles: [["Quads",1],["Glutes",0.9],["Hamstrings",0.45],["Adductors",0.4],["Calves",0.3]],
    mistakes: [["knees","knees","Knees cave in"],["lean","torso","Leaning over to push off"],["slouch","back","Upper back slouches"]],
  },
  "standing-calf-raise-machine": {
    title: "Standing Calf Raise (Machine)",
    muscles: [["Calves",1]],
    mistakes: [["half","feet","Heels rise only half of the way"],["soft","torso","Body rocks forward"],["tempo","torso","Rushing the reps"]],
  },
};

// Name used in the training plans -> demo. Keys are lower case.
const BY_NAME = {
  "bench press": "barbell-bench-press",
  "incline press": "barbell-incline-bench-press",
  "incline dumbbell press": "dumbbell-incline-bench-press",
  "cable fly": "cable-pec-fly",
  "overhead press": "barbell-overhead-press",
  "lateral raises": "dumbbell-lateral-raise",
  "rear delt fly": "dumbbell-rear-delt-fly",
  "face pulls": "cable-rope-face-pulls",
  "tricep pushdown": "cable-bar-pushdown",
  "skull crushers": "ez-bar-skullcrusher",
  "barbell row": "barbell-bent-over-row",
  "lat pulldown": "lat-pulldown",
  "seated cable row": "machine-seated-cable-row",
  "cable row": "machine-seated-cable-row",
  "chest-supported row": "chest-supported-dumbbell-row",
  "weighted pull-ups": "weighted-pull-ups",
  "barbell curl": "barbell-curl",
  "dumbbell curl": "dumbbell-curl",
  "incline curl": "dumbbell-incline-curl",
  "hammer curl": "dumbbell-hammer-curl",
  "squat": "barbell-squat",
  "hack squat": "machine-hack-squat",
  "leg press": "machine-leg-press",
  "leg extension": "machine-leg-extension",
  "romanian deadlift": "barbell-romanian-deadlift",
  "leg curl": "lying-leg-curl",
  "walking lunges": "dumbbell-walking-lunges",
  "step-ups": "dumbbell-step-up-low",
  "calf raises": "standing-calf-raise-machine",
};

// Different ways to write the same thing, applied after plurals are removed.
const SPELLINGS = [
  [/\b(push|pull|chin|sit|step) up\b/g, "$1up"],
  [/\b(push|pull) down\b/g, "$1down"],
  [/\bdead lift\b/g, "deadlift"],
  [/\bskullcrusher\b/g, "skull crusher"],
  [/\bdb\b/g, "dumbbell"],
  [/\bbb\b/g, "barbell"],
  [/\bkb\b/g, "kettlebell"],
  [/\brdl\b/g, "romanian deadlift"],
  [/\bohp\b/g, "overhead press"],
];

// Lower case, no punctuation or plurals, one spelling: "Push-Ups" -> "pushup".
export function simplify(name) {
  const words = name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim()
    .split(" ").map((w) => (/ss$/.test(w) ? w : w.replace(/s$/, ""))).join(" ");
  return SPELLINGS.reduce((text, [from, to]) => text.replace(from, to), words);
}

// Word order doesn't matter: "bench press dumbbell" is "dumbbell bench press".
const toKey = (name) => simplify(name).split(" ").sort().join(" ");

const titleCase = (name) => name.replace(/(^|[\s-])[a-z]/g, (c) => c.toUpperCase());

// Every exercise with a demo: { id, name, names, title, muscles, mistakes }.
// `name` is what the app calls it, `names` are other things people type.
export const DEMO_LIBRARY = [
  ...Object.entries(DEMOS).map(([id, demo]) => {
    const names = Object.keys(BY_NAME).filter((name) => BY_NAME[name] === id).map(titleCase);
    return { id, name: names[0], names: names.slice(1), ...demo };
  }),
  ...Object.entries(EXTRA_DEMOS).map(([id, demo]) => ({ id, names: [], ...demo })),
];

const LOOKUP = new Map(
  DEMO_LIBRARY.flatMap((demo) => [demo.title, ...demo.names, demo.name].map((name) => [toKey(name), demo])),
);

// The 3D demo for an exercise name, or null if there isn't one.
export function getExerciseDemo(name) {
  return LOOKUP.get(toKey(name)) ?? null;
}

// True when two names mean the same exercise, such as "Pushups" and "Push-Up".
export function isSameExercise(a, b) {
  const demo = getExerciseDemo(a);
  return demo ? demo === getExerciseDemo(b) : toKey(a) === toKey(b);
}
