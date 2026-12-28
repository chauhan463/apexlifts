import { useRef, useState } from "react";
import { MAX_TEXT, readLog } from "../utils/readLog";
import { amountText } from "../utils/foods";
import { deleteFood, saveFood } from "../utils/nutrition";
import { addSetsToToday } from "../utils/quickWorkout";
import { saveWorkoutLog, todayISO } from "../utils/workoutLog";
import { useSpeech } from "../utils/useSpeech";
import QuickLogPreview from "./QuickLogPreview";
import styles from "./QuickLog.module.css";

const newId = () => crypto.randomUUID();

// Type or say food and sets, check what was understood, then save.
export default function QuickLog({ userId, unit, goal, plan, useAI, onChange }) {
  const [text, setText]     = useState("");
  const [status, setStatus] = useState("idle"); // "idle" | "reading" | "saving"
  const [draft, setDraft]   = useState(null);   // what was understood, being checked
  const [error, setError]   = useState("");
  const [saved, setSaved]   = useState(null);   // { summary, ids, workout } for undo
  const inputRef = useRef(null);
  const speech = useSpeech((heard) => setText((t) => `${t} ${heard}`.trim().slice(0, MAX_TEXT)));
  const listening = speech.status === "listening";
  const busy = status !== "idle";

  const handleRead = async (e) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setStatus("reading");
    setError("");
    setSaved(null);
    const result = await readLog(text.trim(), { unit, useAI });
    // Ids are given once, so saving again after a failure can't add food twice.
    setDraft({
      ...result,
      key: newId(),
      foods: result.foods.map((food) => ({ ...food, id: newId() })),
      exercises: result.exercises.map((ex) => ({ ...ex, id: newId() })),
    });
    setStatus("idle");
  };

  const handleSave = async ({ foods, exercises }) => {
    setStatus("saving");
    setError("");
    const now = Date.now();
    const entries = foods.map((food, i) => ({
      id: food.id, date: todayISO(), name: food.name, amount: amountText(food.qty, food.unit),
      kcal: food.kcal, protein: food.protein, carbs: food.carbs, fat: food.fat,
      source: food.manual ? "manual" : draft.source, loggedAt: now + i,
    }));
    if (!(await saveFood(userId, entries))) {
      setError("Couldn't save. Check your connection, then try again.");
      setStatus("idle");
      return;
    }
    let workout = null;
    if (exercises.length > 0) {
      try {
        workout = await addSetsToToday({ userId, unit, goal, plan, exercises });
      } catch (e) {
        console.error(e);
        // Food is in. Leave only the sets, so saving again does just those.
        if (entries.length) setDraft((d) => ({ ...d, key: newId(), foods: [], exercises, unknown: [] }));
        setError(entries.length ? "Your food is saved, but the sets aren't. Try again." : "Couldn't save. Check your connection, then try again.");
        setStatus("idle");
        await onChange();
        return;
      }
    }
    const setCount = exercises.reduce((n, ex) => n + ex.sets, 0);
    const summary = [
      entries.length && `${entries.length} ${entries.length === 1 ? "food" : "foods"}`,
      setCount && `${setCount} ${setCount === 1 ? "set" : "sets"}`,
    ].filter(Boolean).join(" and ");
    await onChange();
    setSaved({ summary, ids: entries.map((e) => e.id), workout });
    setDraft(null);
    setText("");
    setStatus("idle");
  };

  const handleUndo = async () => {
    setStatus("saving");
    const undone = (await deleteFood(userId, saved.ids)) && (!saved.workout || (await saveWorkoutLog(userId, saved.workout)));
    await onChange();
    setStatus("idle");
    if (undone) { setSaved(null); setError(""); } else setError("Couldn't undo. Check your connection, then try again.");
  };

  const cancel = () => { setDraft(null); setError(""); inputRef.current?.focus(); };

  return (
    <section className={`card ${styles.card}`} aria-label="Quick log">
      <form className={styles.form} onSubmit={handleRead}>
        <label className={styles.label} htmlFor="quick-log">Quick log</label>
        <div className={styles.bar}>
          <input
            id="quick-log"
            ref={inputRef}
            type="text"
            value={listening ? `${text} ${speech.interim}`.trim() : text}
            readOnly={listening}
            maxLength={MAX_TEXT}
            placeholder={listening ? "Listening…" : "2 roti, 1 katori dal"}
            autoComplete="off"
            enterKeyHint="go"
            onChange={(e) => { setText(e.target.value); setError(""); }}
          />
          {speech.status !== "unsupported" && (
            <button
              type="button"
              className={`${styles.mic}${listening ? ` ${styles.listening}` : ""}`}
              aria-pressed={listening}
              aria-label={listening ? "Stop listening" : "Speak instead"}
              disabled={busy}
              onClick={listening ? speech.stop : speech.start}
            >
              <span aria-hidden="true">{listening ? "■" : "🎤"}</span>
            </button>
          )}
          <button type="submit" className={`btn btn-primary ${styles.go}`} disabled={!text.trim() || busy || listening}>
            {status === "reading" ? "Reading…" : "Log"}
          </button>
        </div>
      </form>

      <div role="status">
        {listening && <p className={styles.hint}>Listening. Say what you ate or lifted.</p>}
        {saved && (
          <p className={styles.saved}>
            <span>✓ Added {saved.summary}</span>
            <button type="button" className={styles.link} onClick={handleUndo} disabled={busy}>Undo</button>
          </p>
        )}
      </div>
      {(error || speech.error) && <p className={styles.error} role="alert">{error || speech.error}</p>}

      {!listening && !draft && !saved && (
        <p className={styles.hint}>
          Or sets, like &quot;3x10 incline db press 22.5{unit} rpe 8&quot;.
          {speech.status === "unsupported" && " This browser has no voice input, but your keyboard's microphone works."}
          {useAI && " We may send this text to Google Gemini to read it."}
        </p>
      )}

      {draft && (
        <QuickLogPreview key={draft.key} draft={draft} unit={unit} saving={status === "saving"} onSave={handleSave} onCancel={cancel} />
      )}
    </section>
  );
}
