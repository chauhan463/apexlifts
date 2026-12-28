import { useState } from "react";
import styles from "./QuickLog.module.css";

const MACROS = [["kcal", "Kcal", 10000], ["protein", "Protein", 1000], ["carbs", "Carbs", 1000], ["fat", "Fat", 1000]];
const round1 = (n) => Math.round(n * 10) / 10;
const inRange = (value, min, max) => value !== "" && Number(value) >= min && Number(value) <= max;

const foodOk = (f) => f.name.trim() && inRange(f.qty, 0.01, 10000) && MACROS.every(([key, , max]) => inRange(f[key], 0, max));
const exerciseOk = (ex) =>
  ex.name.trim() && inRange(ex.sets, 1, 20) && Number.isInteger(Number(ex.sets)) && inRange(ex.reps, 1, 200)
  && inRange(ex.weight || 0, 0, 2000) && inRange(ex.rpe || 0, 0, 10);

function Field({ label, name, value, onChange, step = "any" }) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      <input type="number" inputMode="decimal" min="0" step={step} aria-label={`${name} ${label.toLowerCase()}`} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

// What was understood, editable before it's saved.
export default function QuickLogPreview({ draft, unit, saving, onSave, onCancel }) {
  // `per` keeps the figures for one unit, so changing the amount scales them.
  const withPer = (f) => ({ ...f, per: Object.fromEntries(MACROS.map(([key]) => [key, (Number(f[key]) || 0) / (Number(f.qty) || 1)])) });
  const [foods, setFoods]         = useState(() => draft.foods.map(withPer));
  const [exercises, setExercises] = useState(() => draft.exercises.map((ex) => ({ ...ex, weight: ex.weight || "", rpe: ex.rpe || "" })));
  const [unknown, setUnknown]     = useState(draft.unknown);

  const editFood = (id, key, value) => setFoods((all) => all.map((f) => {
    if (f.id !== id) return f;
    if (key === "name") return { ...f, name: value };
    if (key !== "qty") return withPer({ ...f, [key]: value });
    if (!(Number(value) > 0)) return { ...f, qty: value };
    const scaled = Object.fromEntries(MACROS.map(([k]) => [k, k === "kcal" ? Math.round(f.per[k] * value) : round1(f.per[k] * value)]));
    return { ...f, qty: value, ...scaled };
  }));
  const editExercise = (id, key, value) => setExercises((all) => all.map((ex) => (ex.id === id ? { ...ex, [key]: value } : ex)));

  const addFood = (name = "") => {
    setFoods((all) => [...all, withPer({ id: crypto.randomUUID(), name, qty: 1, unit: "serving", kcal: "", protein: "", carbs: "", fat: "", manual: true })]);
    setUnknown((all) => all.filter((text) => text !== name));
  };

  const empty = foods.length + exercises.length === 0;
  const valid = !empty && foods.every(foodOk) && exercises.every(exerciseOk);

  const save = () => onSave({
    foods: foods.map(({ per, ...f }) => ({
      ...f, name: f.name.trim(), qty: Number(f.qty), kcal: Number(f.kcal), protein: Number(f.protein), carbs: Number(f.carbs), fat: Number(f.fat),
    })),
    exercises: exercises.map((ex) => ({
      ...ex, name: ex.name.trim(), sets: Number(ex.sets), reps: Number(ex.reps), weight: Number(ex.weight) || 0, rpe: Number(ex.rpe) || null,
    })),
  });

  return (
    <div className={styles.preview}>
      <div className={styles.previewHead}>
        <h2>{empty ? "Nothing recognised" : "Check, then save"}</h2>
        <span className={`${styles.badge} ${draft.source === "gemini" ? styles.ai : ""}`}>
          {draft.source === "gemini" ? "✨ Gemini AI" : "⚡ Instant Local"}
        </span>
      </div>

      {foods.map((f) => (
        <fieldset key={f.id} className={styles.item}>
          <legend className={styles.srOnly}>{f.name || "New food"}</legend>
          <div className={styles.itemHead}>
            <input type="text" aria-label="Food name" placeholder="Food name" maxLength={80} value={f.name} onChange={(e) => editFood(f.id, "name", e.target.value)} />
            <button type="button" className={styles.remove} aria-label={`Remove ${f.name || "food"}`} onClick={() => setFoods((all) => all.filter((x) => x.id !== f.id))}>✕</button>
          </div>
          <div className={styles.fields}>
            <Field label={f.unit === "piece" ? "Pieces" : f.unit || "Amount"} name={f.name} value={f.qty} onChange={(v) => editFood(f.id, "qty", v)} />
            {MACROS.map(([key, label]) => <Field key={key} label={label} name={f.name} value={f[key]} onChange={(v) => editFood(f.id, key, v)} />)}
          </div>
        </fieldset>
      ))}

      {exercises.map((ex) => (
        <fieldset key={ex.id} className={styles.item}>
          <legend className={styles.srOnly}>{ex.name || "Exercise"}</legend>
          <div className={styles.itemHead}>
            <input type="text" aria-label="Exercise name" maxLength={80} value={ex.name} onChange={(e) => editExercise(ex.id, "name", e.target.value)} />
            <button type="button" className={styles.remove} aria-label={`Remove ${ex.name}`} onClick={() => setExercises((all) => all.filter((x) => x.id !== ex.id))}>✕</button>
          </div>
          <div className={`${styles.fields} ${styles.four}`}>
            <Field label="Sets" step="1" name={ex.name} value={ex.sets} onChange={(v) => editExercise(ex.id, "sets", v)} />
            <Field label="Reps" step="1" name={ex.name} value={ex.reps} onChange={(v) => editExercise(ex.id, "reps", v)} />
            <Field label={`Weight (${unit})`} name={ex.name} value={ex.weight} onChange={(v) => editExercise(ex.id, "weight", v)} />
            <Field label="RPE" name={ex.name} value={ex.rpe} onChange={(v) => editExercise(ex.id, "rpe", v)} />
          </div>
        </fieldset>
      ))}

      {unknown.length > 0 && (
        <div className={styles.unknown}>
          <p>Couldn&apos;t read this. Add it as a food if you know the numbers:</p>
          {unknown.map((text, i) => (
            <button type="button" key={`${text}-${i}`} className={styles.link} onClick={() => addFood(text)}>+ {text}</button>
          ))}
        </div>
      )}

      {foods.length > 0 && <p className={styles.hint}>Food figures are estimates. Changing the amount updates them.</p>}
      {!empty && !valid && <p className={styles.error} role="alert">Fill in the missing numbers, or remove that item.</p>}

      <div className={styles.actions}>
        <button type="button" className="btn btn-primary" disabled={!valid || saving} onClick={save}>{saving ? "Saving…" : "Save"}</button>
        <button type="button" className="btn btn-ghost" disabled={saving} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
