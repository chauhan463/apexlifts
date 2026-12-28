import { DEMO_LIBRARY, isSameExercise, simplify } from "./exerciseDemos";
import { getMusclesForExercise, MUSCLE_LABELS } from "./muscleMap";

// Everyday words for groups of muscles.
const GROUPS = {
  legs: ["quads", "hamstrings", "glutes", "calves"],
  arms: ["biceps", "triceps", "forearms"],
};

const joined = (text) => text.replace(/ /g, "");

const ENTRIES = DEMO_LIBRARY.map((demo) => {
  const keys = getMusclesForExercise(demo.name);
  const muscles = keys.map((m) => MUSCLE_LABELS[m]);
  const groups = Object.keys(GROUPS).filter((group) => GROUPS[group].includes(keys[0]));
  return {
    name: demo.name,
    // The figure has no spot for a few muscles, so fall back to the demo's own name for them.
    muscles: muscles.length > 0 ? muscles : [demo.muscles[0][0]],
    main: [muscles[0] ?? "", ...groups].map(simplify),
    ownName: simplify(demo.name),
    allNames: [demo.name, demo.title, ...demo.names].map(simplify),
    muscleWords: simplify([...muscles, ...demo.muscles.map(([m]) => m)].join(" ")),
  };
});

// Every typed word starts a word in `text`, or the typing matches with the
// spaces ignored, so "push u" still finds "pushup".
function matches(text, query) {
  const words = text.split(" ");
  return query.split(" ").every((q) => words.some((w) => w.startsWith(q)))
    || (joined(query).length > 2 && joined(text).includes(joined(query)));
}

// Lower is better; 0 means no match.
function rank(entry, query) {
  if (entry.ownName === query) return 1;
  if (entry.main.includes(query)) return 2;
  if (entry.ownName.startsWith(query)) return 3;
  if (matches(entry.ownName, query)) return 4;
  if (entry.allNames.some((name) => matches(name, query))) return 5;
  if (entry.main.some((muscle) => matches(muscle, query))) return 6;
  if (matches(entry.muscleWords, query)) return 7;
  return 0;
}

// Exercises with a demo that fit what was typed, by name first and then by muscle.
export function searchExercises(text) {
  const query = simplify(text);
  if (!query) return [];
  return ENTRIES
    .map((entry) => ({ entry, score: rank(entry, query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => a.score - b.score || a.entry.name.localeCompare(b.entry.name))
    .map(({ entry }) => entry);
}

// Other exercises whose main muscle is the same, leaving out any in `current`.
export function findAlternatives(name, current) {
  const muscle = getMusclesForExercise(name)[0];
  if (!muscle) return [];
  return DEMO_LIBRARY.map((demo) => demo.name)
    .filter((other) => getMusclesForExercise(other)[0] === muscle && !current.some((c) => isSameExercise(c, other)))
    .map((other) => ENTRIES.find((entry) => entry.name === other));
}
