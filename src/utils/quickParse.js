import { FOODS, gramsIn, macrosFor } from "./foods";
import { getExerciseDemo } from "./exerciseDemos";

// Reads things like "2 roti, 1 katori dal" and "3x10 incline db press 22.5kg rpe 8"
// on the device, without a network request.

const NUMBER_WORDS = {
  half: 0.5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20,
};
const UNIT_WORDS = {
  g: "g|gm|gms|gram|grams", kg: "kg|kgs|kilo|kilos|kilogram|kilograms", ml: "ml", l: "l|litre|litres|liter|liters",
  katori: "katori|katoris|vati", cup: "cup|cups", bowl: "bowl|bowls", glass: "glass|glasses", plate: "plate|plates",
  scoop: "scoop|scoops", piece: "piece|pieces|pc|pcs", cube: "cube|cubes", slice: "slice|slices", packet: "packet|packets|pack|packs",
  tbsp: "tbsp|tablespoon|tablespoons", tsp: "tsp|teaspoon|teaspoons",
};
const UNITS = new Map(Object.entries(UNIT_WORDS).flatMap(([unit, words]) => words.split("|").map((word) => [word, unit])));
const UNIT = [...UNITS.keys()].sort((a, b) => b.length - a.length).join("|");
const NUM = "\\d+(?:\\.\\d+)?";

// Words that carry no information of their own.
const FILLER = /\b(i|had|ate|have|did|some|of|a|an|the|with|at|for|my|and|then|also|large|medium|small|today|breakfast|lunch|dinner|snack)\b/g;
const tidy = (text) => text.replace(FILLER, " ").replace(/[@:()\-–—.]+/g, " ").replace(/\s+/g, " ").trim().replace("clean&", "clean and");

const WORDS = FOODS
  .flatMap((food) => food.words.map((word) => ({ food, word })))
  .sort((a, b) => b.word.length - a.word.length); // "peanut butter" before "butter", "egg white" before "egg"

function clean(text) {
  return text.toLowerCase()
    .replace(/(\d),(\d{3})\b/g, "$1$2")
    .replace(/½/g, " 0.5").replace(/¼/g, " 0.25")
    .replace(/\b(\d+)\s*\/\s*(\d+)\b/g, (all, a, b) => (Number(b) ? String(Number(a) / Number(b)) : all))
    .replace(/\b[a-z]+\b/g, (word) => NUMBER_WORDS[word] ?? word)
    .replace(/\b0\.5 (a|an)\b/g, "0.5")
    .replace(/\b(\d+) eggs? omelet/g, (all, eggs) => `${eggs / 2} omelet`) // one omelette in the list is 2 eggs
    .replace(/[×*]/g, "x")
    .replace(/(\d+)\s*x\s*(\d+)\s*x\s*(?=\d)/g, "$1x$2 x "); // "3x10x60kg"
}

// ── Workouts ──

const WEIGHT = `(${NUM})\\s*(kgs?|kilos?|kilograms?|lbs?|pounds?)`;
const SETS = `(\\d+)\\s*(?:x|sets?\\s*(?:of|x)?)\\s*(\\d+)(?:\\s*reps?)?\\b`;
const TAIL = `(?:\\s*(?:x|@|at|with)?\\s*${WEIGHT}\\b)?(?:\\s*@?\\s*rpe\\s*\\d+(?:\\.5)?)?`;
const hasSets = (text) => new RegExp(`\\b${SETS}`).test(text) || /\b\d+\s*reps?\b/.test(text) || new RegExp(`${WEIGHT}\\s*x\\s*\\d+`).test(text);

// "3x10 bench 60kg 3x8 squat 100kg" -> two parts, wherever the name sits.
function splitExercises(text) {
  const found = [...text.matchAll(new RegExp(`\\b${SETS}${TAIL}`, "g"))];
  if (found.length < 2) return [text];
  const nameFirst = tidy(text.slice(0, found[0].index)) !== "";
  const cuts = nameFirst ? found.slice(0, -1).map((m) => m.index + m[0].length) : found.slice(1).map((m) => m.index);
  return [0, ...cuts].map((from, i) => text.slice(from, cuts[i] ?? text.length));
}

const titleCase = (name) => name.replace(/(^|[\s-])[a-z]/g, (c) => c.toUpperCase());

function parseExercise(text, unit, previousName) {
  let rest = text;
  const take = (pattern) => {
    const match = rest.match(new RegExp(pattern));
    if (match) rest = `${rest.slice(0, match.index)} ${rest.slice(match.index + match[0].length)}`;
    return match;
  };
  const rpe = take(`@?\\s*\\brpe\\s*(\\d+(?:\\.5)?)`);
  let sets = 1;
  let reps;
  let weight;
  const single = take(`${WEIGHT}\\s*x\\s*(\\d+)\\b`); // "60kg x 8"
  if (single) { weight = single; reps = Number(single[3]); }
  const full = take(`\\b${SETS}`);
  if (full) { sets = Number(full[1]); reps = Number(full[2]); }
  weight ??= take(`(?:\\bx|@)?\\s*${WEIGHT}\\b`);
  const bare = weight ? null : take(`(?:@|\\bat|\\bx)\\s*(${NUM})\\b`); // "3x10 squat @ 60"
  if (reps === undefined) reps = Number(take(`\\b(\\d+)\\s*reps?\\b`)?.[1]);
  const typed = tidy(rest);
  const name = typed ? getExerciseDemo(typed)?.name ?? titleCase(typed) : previousName;
  if (!name || !(reps > 0 && reps <= 200) || !(sets > 0 && sets <= 20)) return null;

  const amount = Number(weight?.[1] ?? bare?.[1] ?? 0);
  const typedUnit = !weight ? unit : /^k/.test(weight[2]) ? "kg" : "lbs";
  return {
    name, sets, reps, rpe: rpe ? Math.min(10, Number(rpe[1])) : null,
    weight: convert(amount, typedUnit, unit),
  };
}

export function convert(weight, from, to) {
  if (!weight || from === to) return weight || 0;
  return Math.round((to === "lbs" ? weight * 2.20462 : weight * 0.453592) * 10) / 10;
}

// ── Food ──

function findFoods(text) {
  const found = [];
  let left = text;
  for (const { food, word } of WORDS) {
    const pattern = new RegExp(`\\b${word}s?\\b`, "g");
    left = left.replace(pattern, (match, at) => {
      found.push({ food, at, end: at + match.length });
      return "\u0000".repeat(match.length); // taken, and keeps positions the same
    });
  }
  return found.sort((a, b) => a.at - b.at);
}

function toFood(food, amount, typedUnit) {
  let qty = amount;
  let unit = typedUnit;
  if (qty === undefined) [qty, unit] = typedUnit ? [1, typedUnit] : food.usual;
  // "2 roti" counts pieces, "200 paneer" means grams, and "2 dal" means two katoris.
  else if (!unit) unit = food.usual[1];
  let each = gramsIn(food, unit);
  if (!each) { [, unit] = food.usual; each = gramsIn(food, unit); }
  return { name: food.name, qty, unit, ...macrosFor(food, qty * each) };
}

function parseFoods(text) {
  const matches = findFoods(text);
  const foods = [];
  const unknown = [];
  const before = new RegExp(`(?:(${NUM})\\s*(${UNIT})?|\\b(${UNIT}))\\s*(?:of\\s+)?$`);
  const after = new RegExp(`^\\s*(?:-|:)?\\s*(${NUM})\\s*(${UNIT})?\\b`);
  // "paneer 200g rice 150g": amounts follow the names when the first one has none before it.
  const first = matches[0];
  const amountsAfter = !/\d/.test(text.slice(0, first.at)) && after.test(text.slice(first.end));

  let from = 0;
  matches.forEach(({ food, at, end }, i) => {
    const next = matches[i + 1]?.at ?? text.length;
    let lead = text.slice(from, at);
    let amount;
    let unit;
    let used = end;
    if (amountsAfter) {
      const match = text.slice(end, next).match(after);
      if (match) { amount = Number(match[1]); unit = UNITS.get(match[2]); used = end + match[0].length; }
    } else {
      const trimmed = lead.replace(/\b(large|medium|small|boiled|cooked|plain|fresh|grilled|steamed)\s*$/, "").trimEnd() + " ";
      const match = trimmed.match(before);
      if (match) {
        amount = match[1] === undefined ? undefined : Number(match[1]);
        unit = UNITS.get(match[2] ?? match[3]);
        lead = trimmed.slice(0, match.index);
      }
    }
    if (tidy(lead)) unknown.push(tidy(lead));
    if (amount !== 0) foods.push(toFood(food, amount, unit));
    from = used;
  });
  const rest = tidy(text.slice(from));
  if (rest) unknown.push(rest);
  return { foods, unknown };
}

// `unit` is the person's weight unit. Returns { source, foods, exercises, unknown }.
export function parseLocally(text, unit) {
  const result = { source: "local", foods: [], exercises: [], unknown: [] };
  const parts = clean(text)
    .replace(/\bclean and\b/g, "clean&") // clean and jerk, clean and press: tidy() puts the "and" back
    .split(/,(?!\d{3}\b)|[;\n+]|\.(?!\d)|\b(?:and|then|plus|with)\b/)
    .map((part) => part.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (hasSets(part)) {
      for (const piece of splitExercises(part)) {
        const exercise = parseExercise(piece, unit, result.exercises.at(-1)?.name);
        if (exercise) result.exercises.push(exercise);
        else if (tidy(piece)) result.unknown.push(tidy(piece));
      }
    } else if (findFoods(part).length > 0) {
      const { foods, unknown } = parseFoods(part);
      result.foods.push(...foods);
      result.unknown.push(...unknown);
    } else {
      // "bench press with 60 kg": a weight on its own belongs to the exercise before it.
      const last = result.exercises.at(-1);
      const weight = part.match(new RegExp(`^${WEIGHT}$`));
      if (last && !last.weight && weight) last.weight = convert(Number(weight[1]), /^k/.test(weight[2]) ? "kg" : "lbs", unit);
      else if (tidy(part)) result.unknown.push(tidy(part));
    }
  }
  return result;
}
