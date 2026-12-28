import { GOALS } from "../../constants";
import { PACES } from "../../utils/calculations";
import styles from "./Steps.module.css";

const DURATIONS = {
  "Lose fat": [
    { label: "Just starting",  weeks: 0  },
    { label: "1–4 weeks",      weeks: 2  },
    { label: "4–8 weeks",      weeks: 6  },
    { label: "8–12 weeks",     weeks: 10 },
    { label: "12+ weeks",      weeks: 14 },
  ],
  "Build muscle": [
    { label: "Just starting",  weeks: 0  },
    { label: "1–4 weeks",      weeks: 2  },
    { label: "4–8 weeks",      weeks: 6  },
    { label: "8–12 weeks",     weeks: 10 },
    { label: "12+ weeks",      weeks: 14 },
  ],
  "Recomposition": [
    { label: "Just starting",  weeks: 0  },
    { label: "1–8 weeks",      weeks: 4  },
    { label: "8–16 weeks",     weeks: 12 },
    { label: "16+ weeks",      weeks: 18 },
  ],
  "Maintain weight": [
    { label: "Just starting",     weeks: 0  },
    { label: "1–4 weeks",         weeks: 2  },
    { label: "1–3 months",        weeks: 8  },
    { label: "3–6 months",        weeks: 18 },
    { label: "6+ months",         weeks: 28 },
  ],
  "Improve performance": [
    { label: "Just starting",  weeks: 0  },
    { label: "1–4 weeks",      weeks: 2  },
    { label: "4–8 weeks",      weeks: 6  },
    { label: "8–12 weeks",     weeks: 10 },
    { label: "12+ weeks",      weeks: 14 },
  ],
};

const WEIGHT_LABEL = {
  "Lose fat":            { label: "Weight lost so far", hint: "e.g. 3" },
  "Build muscle":        { label: "Weight gained so far", hint: "e.g. 2" },
  "Recomposition":       null,
  "Maintain weight":     null,
  "Improve performance": null,
};

const PHASE_QUESTIONS = {
  "Lose fat":            "⏱ How long have you been cutting?",
  "Build muscle":        "⏱ How long have you been bulking?",
  "Recomposition":       "⏱ How long have you been recomping?",
  "Maintain weight":     "⏱ How long have you been in maintenance?",
  "Improve performance": "⏱ How long have you been in this performance phase?",
};

export default function StepGoal({ form, onChange, onNext, onBack }) {
  const durations  = form.goal ? DURATIONS[form.goal] : null;
  const weightMeta = form.goal ? WEIGHT_LABEL[form.goal] : null;
  const canProceed = !!form.goal;

  return (
    <>
      <div className={styles.header}>
        <div className={styles.eyebrow}>Step 1 of 3 — Your Goal</div>
        <h2 className={styles.title}>What are you training for?</h2>
        <p className={styles.sub}>
          This shapes your calorie target.
        </p>
      </div>

      <div className="card">
        {/* Goal selection */}
        <div className={styles.goalList}>
          {GOALS.map((g) => (
            <button
              type="button"
              key={g.label}
              aria-pressed={form.goal === g.label}
              className={`${styles.goalCard}${form.goal === g.label ? ` ${styles.goalActive}` : ""}`}
              onClick={() => {
                onChange("goal", g.label);
                onChange("cutDuration", 0); // auto-select "Just starting"
                onChange("weightLost", "");
                onChange("pace", "steady");
              }}
            >
              <span className={styles.goalIcon} aria-hidden="true">{g.icon}</span>
              <div className={styles.goalText}>
                <div className={styles.goalName}>{g.label}</div>
                <div className={styles.goalDesc}>{g.desc}</div>
              </div>
              <div className={styles.goalRadio} aria-hidden="true" />
            </button>
          ))}
        </div>

        {form.goal === "Lose fat" && (
          <div className={styles.deficitSection}>
            <div className={styles.deficitLabel}>How fast do you want to lose it?</div>
            <div className="pills">
              {PACES.map((p) => {
                const on = (form.pace ?? "slow") === p.id;
                return (
                  <button type="button" key={p.id} aria-pressed={on} className={`pill ${styles.pillStack}${on ? " active" : ""}`} onClick={() => onChange("pace", p.id)}>
                    {p.label}
                    <span className={styles.pillHint}>{p.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Duration question — shown after goal is selected */}
        {form.goal && durations && (
          <div className={styles.deficitSection}>
            <div className={styles.deficitLabel}>
              {PHASE_QUESTIONS[form.goal]}
            </div>
            <p className={styles.deficitSub}>
              We use this to tailor the advice you see.
            </p>
            <div className="pills">
              {durations.map((d) => (
                <button
                  type="button"
                  key={d.label}
                  aria-pressed={form.cutDuration === d.weeks}
                  className={`pill${form.cutDuration === d.weeks ? " active" : ""}`}
                  onClick={() => onChange("cutDuration", d.weeks)}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {/* Weight change input — only for lose fat / build muscle */}
            {weightMeta && form.cutDuration > 0 && (
              <div className="field" style={{ marginTop: 14 }}>
                <label>
                  {weightMeta.label} ({form.weightUnit}) <span>optional</span>
                </label>
                <input
                  type="number"
                  placeholder={weightMeta.hint}
                  min={0} max={50} step={0.5}
                  value={form.weightLost || ""}
                  onChange={(e) => onChange("weightLost", e.target.value)}
                />
              </div>
            )}
          </div>
        )}

        <button
          className="btn btn-primary"
          disabled={!canProceed}
          onClick={onNext}
        >
          Continue →
        </button>
        <button className="btn btn-ghost" onClick={onBack}>← Back</button>
      </div>
    </>
  );
}
