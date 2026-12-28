import { useState } from "react";
import { getExerciseDemo, isSameExercise } from "../../utils/exerciseDemos";
import { formatExercise, parseExercise } from "../../utils/trainingPlan";
import AddExercise from "../AddExercise";
import styles from "./DayEditor.module.css";

const MAX_EXERCISES = 15;
const isWhole = (value, max) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= max;

let nextKey = 0;
const toRow = (text) => {
  const { name, sets, reps } = parseExercise(text);
  return { key: nextKey++, name, sets: String(sets), reps: String(reps) };
};

// Edits one training day. Nothing changes until Save.
//   sameDays: other days with exactly this workout, which can be changed along with it
//   onSave(session, alsoSameDays) resolves to false when it couldn't be saved
export default function DayEditor({ day, session, sameDays, gender, onSave, onCancel }) {
  const [name, setName]       = useState(session.name);
  const [rows, setRows]       = useState(() => session.exercises.map(toRow));
  const [picking, setPicking] = useState(null); // key of the exercise being swapped, or "new"
  const [also, setAlso]       = useState(false);
  const [note, setNote]       = useState("");
  const [saving, setSaving]   = useState(false);

  const edit = (key, change) => setRows((all) => all.map((row) => (row.key === key ? { ...row, ...change } : row)));

  const move = (index, by) => setRows((all) => {
    const next = [...all];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    return next;
  });

  const pick = (typed) => {
    const chosen = getExerciseDemo(typed)?.name ?? typed.slice(0, 80);
    if (rows.some((row) => row.key !== picking && isSameExercise(row.name, chosen))) {
      setNote(`${chosen} is already in this workout.`);
      return;
    }
    setNote("");
    if (picking === "new") setRows((all) => [...all, { key: nextKey++, name: chosen, sets: "3", reps: "10" }]);
    else edit(picking, { name: chosen });
    setPicking(null);
  };

  const valid = name.trim() && rows.length > 0 && rows.every((row) => isWhole(row.sets, 10) && isWhole(row.reps, 100));

  const save = async () => {
    setSaving(true);
    setNote("");
    const saved = await onSave({ ...session, name: name.trim(), exercises: rows.map(formatExercise) }, also);
    if (saved) return; // the editor has closed
    setSaving(false);
    setNote("Couldn't save. Check your connection, then try again.");
  };

  const picker = (like) => (
    <AddExercise
      gender={gender}
      current={rows.map((row) => row.name)}
      like={like}
      onAdd={pick}
      onCancel={() => { setPicking(null); setNote(""); }}
    />
  );

  return (
    <section className={styles.wrap} aria-label={`Edit ${day}`}>
      <label className={styles.nameField}>
        <span>{day} workout name</span>
        <input type="text" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </label>

      <ol className={styles.list}>
        {rows.map((row, i) => (
          <li key={row.key}>
            <div className={styles.name}>{row.name}</div>
            <div className={styles.controls}>
              <input type="text" inputMode="numeric" maxLength={2} aria-label={`${row.name} sets`} value={row.sets} onChange={(e) => edit(row.key, { sets: e.target.value })} />
              <span aria-hidden="true">×</span>
              <input type="text" inputMode="numeric" maxLength={3} aria-label={`${row.name} reps`} value={row.reps} onChange={(e) => edit(row.key, { reps: e.target.value })} />
              <span className={styles.gap} />
              <button type="button" aria-label={`Move ${row.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" aria-label={`Move ${row.name} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" className={styles.swap} aria-label={`Swap ${row.name}`} aria-expanded={picking === row.key} onClick={() => { setNote(""); setPicking(picking === row.key ? null : row.key); }}>Swap</button>
              <button type="button" aria-label={`Remove ${row.name}`} onClick={() => { setRows((all) => all.filter((r) => r.key !== row.key)); if (picking === row.key) setPicking(null); }}>✕</button>
            </div>
            {picking === row.key && picker(row.name)}
          </li>
        ))}
      </ol>

      {picking === "new" ? picker() : rows.length < MAX_EXERCISES && (
        <button type="button" className={styles.add} onClick={() => { setNote(""); setPicking("new"); }}>+ Add exercise</button>
      )}

      {sameDays.length > 0 && (
        <label className={styles.also}>
          <input type="checkbox" checked={also} onChange={(e) => setAlso(e.target.checked)} />
          <span>Also change {sameDays.join(" and ")}, which {sameDays.length === 1 ? "has" : "have"} the same workout</span>
        </label>
      )}

      {!valid && (
        <p className={styles.note}>
          {rows.length === 0 ? "Add at least one exercise." : !name.trim() ? "Give this workout a name." : "Use 1 to 10 sets and 1 to 100 reps."}
        </p>
      )}
      <p className={styles.note} role="alert">{note}</p>

      <div className={styles.actions}>
        <button type="button" className="btn btn-primary" disabled={!valid || saving} onClick={save}>{saving ? "Saving…" : "Save"}</button>
        <button type="button" className="btn btn-ghost" disabled={saving} onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}
