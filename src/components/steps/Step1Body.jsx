import { useState } from "react";
import { ADULT_AGE, calcBMR, getPace, isUnderweight, toCm, toKg } from "../../utils/calculations";
import BodyFat from "../BodyFat";
import styles from "./Steps.module.css";

// Parse "5'10" stored value back to { ft, inch }
const parseFtIn = (val) => {
  if (!val) return { ft: "", inch: "" };
  const str = String(val);
  if (str.includes("'")) {
    const [ft, inch] = str.split("'");
    return { ft: ft ?? "", inch: inch ?? "" };
  }
  return { ft: str, inch: "" };
};

const validate = (form) => {
  const errors = {};
  const age = parseInt(form.age);
  if (!form.age || isNaN(age) || age < 13 || age > 99)
    errors.age = "Enter an age between 13 and 99";

  const weight = parseFloat(form.weightVal);
  if (!form.weightVal || isNaN(weight) || weight <= 0)
    errors.weight = "Enter a valid weight";
  else if (form.weightUnit === "kg" && (weight < 30 || weight > 300))
    errors.weight = "Weight seems off — check your value";
  else if (form.weightUnit === "lbs" && (weight < 66 || weight > 660))
    errors.weight = "Weight seems off — check your value";

  if (form.heightUnit === "cm") {
    const height = parseFloat(form.heightVal);
    if (!form.heightVal || isNaN(height) || height <= 0)
      errors.height = "Enter a valid height";
    else if (height < 100 || height > 250)
      errors.height = "Height seems off — check your value";
  } else {
    const { ft, inch } = parseFtIn(form.heightVal);
    const ftNum = parseInt(ft);
    const inNum = parseFloat(inch) || 0;
    if (!ft || isNaN(ftNum) || ftNum <= 0)
      errors.height = "Enter a valid height";
    else if (ftNum < 3 || ftNum > 8)
      errors.height = "Height seems off — check your value";
    else if (inNum < 0 || inNum > 11)
      errors.heightIn = "Inches must be 0 – 11";
  }

  return errors;
};

export default function StepBody({ form, onChange, onNext, onBack }) {
  const [showOptional, setShowOptional] = useState(false);
  const [estimating, setEstimating] = useState(false);

  const errors = validate(form);
  const canProceed = form.age && form.heightVal && form.weightVal && Object.keys(errors).length === 0;

  const cutting = form.goal === "Lose fat" || form.goal === "Recomposition";
  const adult = parseInt(form.age) >= ADULT_AGE;
  const tooLight = canProceed && adult && cutting && isUnderweight(form);
  const slowed = canProceed && adult && form.goal === "Lose fat" && !tooLight && getPace(form).id !== (form.pace ?? "slow");

  const { ft, inch } = parseFtIn(form.heightVal);

  const handleFtChange  = (newFt)  => onChange("heightVal", `${newFt}'${inch}`);
  const handleInChange  = (newIn)  => onChange("heightVal", `${ft}'${newIn}`);

  // Auto-convert entered weight when switching between kg and lbs
  const handleWeightUnitChange = (nextUnit) => {
    if (nextUnit === form.weightUnit) return;
    const num = parseFloat(form.weightVal);
    if (!isNaN(num) && num > 0) {
      const converted = nextUnit === "lbs" ? num * 2.20462 : num * 0.453592;
      onChange("weightVal", String(Math.round(converted * 10) / 10));
    }
    const change = parseFloat(form.weightLost); // typed on the goal step, in the old unit
    if (change > 0) onChange("weightLost", String(Math.round(change * (nextUnit === "lbs" ? 2.20462 : 0.453592) * 10) / 10));
    onChange("weightUnit", nextUnit);
  };

  // Live rough maintenance estimate — shown when all body fields are valid
  const roughMaintenance = (() => {
    if (!canProceed) return null;
    const age = parseInt(form.age);
    const wKg = toKg(form.weightVal, form.weightUnit);
    const hCm = toCm(form.heightVal, form.heightUnit);
    if (!age || !wKg || !hCm) return null;
    const bmr = calcBMR(wKg, hCm, age, form.gender);
    return Math.round((bmr * 1.5) / 50) * 50;
  })();

  return (
    <>
      <div className={styles.header}>
        <div className={styles.eyebrow}>Step 2 of 3 — Your Body</div>
        <h2 className={styles.title}>Tell us about your body</h2>
        <p className={styles.sub}>We use these to estimate how much you burn in a day.</p>
      </div>

      <div className="card">
        <div className="row-2">
          <div className="field">
            <label>Age</label>
            <input
              type="number" placeholder="25" min={13} max={99}
              value={form.age}
              onChange={(e) => onChange("age", e.target.value)}
            />
            {form.age && errors.age && <div className={styles.fieldErr}>{errors.age}</div>}
          </div>
          <div className="field">
            <label>Gender</label>
            <select value={form.gender} onChange={(e) => onChange("gender", e.target.value)}>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </div>
        </div>

        {form.heightUnit === "cm" ? (
          <div className="row-3">
            <div className="field">
              <label>Height</label>
              <input
                type="number"
                placeholder="175"
                value={form.heightVal}
                onChange={(e) => onChange("heightVal", e.target.value)}
              />
              {form.heightVal && errors.height && <div className={styles.fieldErr}>{errors.height}</div>}
            </div>
            <div className="field">
              <label>Unit</label>
              <select value={form.heightUnit} onChange={(e) => { onChange("heightUnit", e.target.value); onChange("heightVal", ""); }}>
                <option value="cm">cm</option>
                <option value="ft">ft / in</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="row-3">
            <div className="field">
              <label>Feet</label>
              <input
                type="number" placeholder="5" min={3} max={8}
                value={ft}
                onChange={(e) => handleFtChange(e.target.value)}
              />
              {ft && errors.height && <div className={styles.fieldErr}>{errors.height}</div>}
            </div>
            <div className="field">
              <label>Inches</label>
              <input
                type="number" placeholder="10" min={0} max={11}
                value={inch}
                onChange={(e) => handleInChange(e.target.value)}
              />
              {inch && errors.heightIn && <div className={styles.fieldErr}>{errors.heightIn}</div>}
            </div>
            <div className="field">
              <label>Unit</label>
              <select value={form.heightUnit} onChange={(e) => { onChange("heightUnit", e.target.value); onChange("heightVal", ""); }}>
                <option value="cm">cm</option>
                <option value="ft">ft / in</option>
              </select>
            </div>
          </div>
        )}

        <div className="row-3">
          <div className="field">
            <label>Weight</label>
            <input
              type="number"
              placeholder={form.weightUnit === "kg" ? "70" : "154"}
              value={form.weightVal}
              onChange={(e) => onChange("weightVal", e.target.value)}
            />
            {form.weightVal && errors.weight && <div className={styles.fieldErr}>{errors.weight}</div>}
          </div>
          <div className="field">
            <label>Unit</label>
            <select value={form.weightUnit} onChange={(e) => handleWeightUnitChange(e.target.value)}>
              <option value="kg">kg</option>
              <option value="lbs">lbs</option>
            </select>
          </div>
        </div>

        {/* Optional fields toggle */}
        <button
          type="button"
          className={styles.optionalToggle}
          aria-expanded={showOptional}
          onClick={() => setShowOptional((s) => !s)}
        >
          <span>{showOptional ? "▲" : "+"} Optional details</span>
          <span className={styles.optionalHint}>name · body fat %</span>
        </button>

        {showOptional && (
          <div className={styles.optionalFields}>
            <div className="field">
              <label>First name <span>(makes it personal)</span></label>
              <input
                placeholder="e.g. Arjun"
                value={form.name}
                onChange={(e) => onChange("name", e.target.value)}
              />
            </div>
            <div className="field">
              <label>
                Body fat % <span>(helps most if you're muscular)</span>
              </label>
              <input
                type="number"
                placeholder="e.g. 18"
                min={3} max={60}
                value={form.bodyFat}
                onChange={(e) => onChange("bodyFat", e.target.value)}
              />
              {!estimating && (
                <button type="button" className={styles.estimate} disabled={!canProceed} onClick={() => setEstimating(true)}>
                  {canProceed ? "Don't know it? Estimate it" : "Fill in age, height and weight to estimate it"}
                </button>
              )}
            </div>
            {estimating && canProceed && (
              <BodyFat
                form={form}
                onUse={(percent, body) => { onChange("bodyFat", String(percent)); onChange("body", body); setEstimating(false); }}
              />
            )}
          </div>
        )}

        {tooLight && (
          <div className={styles.preview} role="status">
            Your weight is below the healthy range for your height, so we won&apos;t set a fat-loss target. Your plan will hold your weight instead.
            <button type="button" className={styles.estimate} onClick={() => { onChange("goal", "Build muscle"); onChange("cutDuration", 0); onChange("weightLost", ""); }}>
              Switch to building muscle
            </button>
          </div>
        )}
        {slowed && (
          <div className={styles.preview} role="status">You&apos;re already light for your height, so we&apos;ll keep fat loss slow.</div>
        )}

        {/* Live calorie preview */}
        {roughMaintenance && (
          <div className={styles.preview}>
            Your maintenance is roughly{" "}
            <strong>~{roughMaintenance.toLocaleString()} kcal</strong>
            {" "}— the next step refines this.
          </div>
        )}

        <button className="btn btn-primary" disabled={!canProceed} onClick={onNext}>
          Continue →
        </button>
        <button className="btn btn-ghost" onClick={onBack}>← Back</button>
      </div>
    </>
  );
}
