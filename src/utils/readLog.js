import { supabase } from "../lib/supabaseClient";
import { getExerciseDemo } from "./exerciseDemos";
import { convert, parseLocally } from "./quickParse";

export const MAX_TEXT = 300; // same as api/parse-log.js

let aiOff = false; // the server has no key, so don't ask again until the page reloads

const num = (value, max) => Math.min(max, Math.max(0, Math.round((Number(value) || 0) * 10) / 10));
const word = (value, max) => String(value ?? "").trim().slice(0, max);
const list = (value) => (Array.isArray(value) ? value.slice(0, 20) : []);

// AI answers are checked like any other outside data.
function toResult(data, unit) {
  return {
    source: "gemini",
    foods: list(data.foods).map((f) => ({
      name: word(f.name, 80), qty: num(f.qty, 10000) || 1, unit: word(f.unit, 12),
      kcal: num(f.kcal, 10000), protein: num(f.protein, 1000), carbs: num(f.carbs, 1000), fat: num(f.fat, 1000),
    })).filter((f) => f.name),
    exercises: list(data.exercises).map((ex) => {
      const name = word(ex.name, 80);
      return {
        name: getExerciseDemo(name)?.name ?? name,
        sets: Math.min(20, Math.max(1, Math.round(Number(ex.sets) || 1))),
        reps: Math.min(200, Math.max(1, Math.round(Number(ex.reps) || 1))),
        weight: convert(num(ex.weight, 2000), ex.weightUnit === "lbs" ? "lbs" : "kg", unit),
        rpe: num(ex.rpe, 10) || null,
      };
    }).filter((ex) => ex.name),
    unknown: list(data.unknown).map((text) => word(text, 80)).filter(Boolean),
  };
}

async function askGemini(text, unit) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const response = await fetch("/api/parse-log", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ text, unit }),
    signal: AbortSignal.timeout(12000),
  });
  if (response.status === 503 || response.status === 404) aiOff = true;
  if (!response.ok) return null;
  const result = toResult(await response.json(), unit);
  return result.foods.length || result.exercises.length ? result : null;
}

// Reads a note into { source, foods, exercises, unknown }. Uses Gemini when `useAI` is
// set and the server has a key, otherwise the reader on this device.
export async function readLog(text, { unit, useAI }) {
  if (useAI && supabase && !aiOff) {
    try {
      const result = await askGemini(text, unit);
      if (result) return result;
    } catch { /* offline, slow or a bad answer: read it here instead */ }
  }
  return parseLocally(text, unit);
}
