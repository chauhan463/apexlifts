import { useEffect, useRef, useState } from "react";
import { ADULT_AGE, toCm, toKg } from "../utils/calculations";
import { BACKGROUNDS, checkMeasurements, estimateBodyFat } from "../utils/bodyFat";
import { waistFromPhotos } from "../utils/silhouette";
import styles from "./BodyFat.module.css";

const VIEWS = [["front", "Front photo"], ["side", "Side photo"]];
const FIELDS = [
  ["waistCm", "Waist", "level with your belly button, relaxed"],
  ["neckCm", "Neck", "just below the Adam's apple"],
  ["narrowCm", "Narrowest waist", "the smallest part, often above the belly button"],
  ["hipCm", "Hips", "around the widest part"],
];
const round1 = (n) => Math.round(n * 10) / 10;

// One photo: choose it, then see the line that was measured.
function Photo({ label, state, disabled, onPick, onClear }) {
  const holder = useRef(null);
  useEffect(() => {
    if (state?.canvas) holder.current?.replaceChildren(state.canvas);
  }, [state]);
  return (
    <div className={styles.photo}>
      {state?.canvas && <div className={styles.shot} ref={holder} role="img" aria-label={`${label}, with your waist marked`} />}
      <label className={`${styles.pick}${disabled ? ` ${styles.off}` : ""}`}>
        {state?.busy ? "Measuring…" : state?.size ? `Change ${label.toLowerCase()}` : `+ ${label}`}
        <input type="file" accept="image/*" disabled={disabled} onChange={(e) => { const file = e.target.files[0]; e.target.value = ""; if (file) onPick(file); }} />
      </label>
      {state?.size && <button type="button" className={styles.link} aria-label={`Remove ${label.toLowerCase()}`} onClick={onClear}>Remove</button>}
      {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
    </div>
  );
}

// Estimates body fat from what the form already has, plus an optional tape and photos.
// onUse(percent, body) gets the estimate and the typed measurements; photos go nowhere.
export default function BodyFat({ form, onUse, useLabel = "Use this" }) {
  const inches = form.heightUnit === "ft";
  const perUnit = inches ? 2.54 : 1;
  const saved = form.body ?? {};
  const [typed, setTyped] = useState(() => Object.fromEntries(
    [...FIELDS.map(([key]) => key), "tricepsMm"].map((key) => [key, saved[key] ? String(round1(saved[key] / (key === "tricepsMm" ? 1 : perUnit))) : ""]),
  ));
  const [background, setBackground] = useState(saved.background ?? "");
  const [photos, setPhotos] = useState({}); // { front, side }: { busy } | { size, canvas } | { error }
  const [result, setResult] = useState(null);
  const latest = useRef({}); // newest file per view, so a slow older one can't replace it
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  if (parseInt(form.age) < ADULT_AGE) {
    return <p className={styles.note}>Body fat estimates are for adults only. These formulas don&apos;t work while you&apos;re still growing.</p>;
  }

  const heightCm = toCm(form.heightVal, form.heightUnit);
  const body = Object.fromEntries(Object.entries(typed).map(([key, value]) => [
    key, value === "" ? null : Number(value) * (key === "tricepsMm" ? 1 : perUnit),
  ]));
  const errors = checkMeasurements({ ...body, heightCm });
  const busy = VIEWS.some(([view]) => photos[view]?.busy);
  const photoWaistCm = photos.front?.size && photos.side?.size ? waistFromPhotos(photos.front.size, photos.side.size, heightCm) : null;
  const onePhoto = !!photos.front?.size !== !!photos.side?.size;

  const setField = (key, value) => { setTyped((t) => ({ ...t, [key]: value })); setResult(null); };
  const setPhoto = (view, state) => { setPhotos((p) => ({ ...p, [view]: state })); setResult(null); };

  const pickPhoto = async (view, file) => {
    latest.current[view] = file;
    setPhoto(view, { busy: true });
    let state;
    try {
      const { scanPhoto } = await import("../utils/bodyScan");
      state = await scanPhoto(file, view);
    } catch (e) {
      console.error(e);
      state = { error: "Couldn't load the photo tool. Check your connection, or use a tape instead." };
    }
    if (alive.current && latest.current[view] === file) setPhoto(view, state);
  };

  const calculate = () => setResult(estimateBodyFat({
    ...body, photoWaistCm, background: background || "Other", gender: form.gender,
    age: parseInt(form.age), heightCm, weightKg: toKg(form.weightVal, form.weightUnit),
  }));

  const length = (cm) => (inches ? `${round1(cm / 2.54)} in` : `${Math.round(cm)} cm`);
  const mass = (kg) => (form.weightUnit === "lbs" ? `${Math.round(kg * 2.20462)} lbs` : `${Math.round(kg)} kg`);
  const fields = form.gender === "Male" ? FIELDS.filter(([key]) => key !== "hipCm" && key !== "narrowCm") : FIELDS;

  return (
    <div className={styles.wrap}>
      <p className={styles.note}>Everything here is optional. A tape around your waist and neck helps the most.</p>

      <label className={styles.select}>
        <span>Background</span>
        <select value={background} onChange={(e) => { setBackground(e.target.value); setResult(null); }}>
          <option value="">Prefer not to say</option>
          {BACKGROUNDS.map((b) => <option key={b}>{b}</option>)}
        </select>
      </label>
      <p className={styles.note}>Asian adults often carry more fat at the same weight, so some formulas differ.</p>

      <h3 className={styles.heading}>Tape measure</h3>
      {[...fields, ...(background === "South Asian" ? [["tricepsMm", "Triceps skinfold", "only if you have a caliper"]] : [])].map(([key, label, hint]) => (
        <label className={styles.field} key={key}>
          <span>{label}<small>{hint}</small></span>
          <span className={styles.input}>
            <input type="number" inputMode="decimal" min="0" step="any" value={typed[key]} onChange={(e) => setField(key, e.target.value)} />
            {key === "tricepsMm" ? "mm" : inches ? "in" : "cm"}
          </span>
          {errors[key] && <span className={styles.error} role="alert">{errors[key]}</span>}
        </label>
      ))}

      <h3 className={styles.heading}>Photos</h3>
      <p className={styles.note}>
        They measure your waist if you have no tape. Wear fitted clothes, prop the phone at waist height and get your whole body in.
        For the front, hold your arms away from your sides. For the side, reach them forward.
      </p>
      <p className={styles.note}><strong>Your photos stay on this device.</strong> They&apos;re never uploaded or saved.</p>
      <div className={styles.photos}>
        {VIEWS.map(([view, label]) => (
          <Photo
            key={view}
            label={label}
            state={photos[view]}
            disabled={busy}
            onPick={(file) => pickPhoto(view, file)}
            onClear={() => setPhoto(view, undefined)}
          />
        ))}
      </div>
      {photoWaistCm && <p className={styles.note}>Waist from photos: about {length(photoWaistCm)}. If the orange lines miss your waist, retake the photos.</p>}
      {onePhoto && !busy && <p className={styles.note}>Add the other photo too. It takes both to measure your waist.</p>}

      {!result && (
        <button type="button" className="btn btn-primary" disabled={busy || Object.keys(errors).length > 0} onClick={calculate}>
          Estimate my body fat
        </button>
      )}

      {result && (
        <section className={styles.result} aria-label="Your estimate">
          <p className={styles.big}>About {result.percent}%</p>
          <p className={styles.range}>Most likely between {result.low}% and {result.high}%</p>
          <dl className={styles.facts}>
            <div><dt>Weight without fat</dt><dd>about {mass(result.leanKg)}</dd></div>
            {result.waistToHeight && (
              <div>
                <dt>Waist</dt>
                <dd>{Math.round(result.waistToHeight * 100)}% of your height{result.waistToHeight >= 0.5 ? ". Under 50% is healthier" : ""}</dd>
              </div>
            )}
            {result.parts.map((p) => <div key={p.name}><dt>From: {p.name.toLowerCase()}</dt><dd>{p.value}%</dd></div>)}
          </dl>
          {result.photoOff && <p className={styles.warn}>Your tape and photos disagree about your waist. Measure again to be sure.</p>}
          {result.disagree && <p className={styles.warn}>The methods disagree a lot here, so treat this as a rough guess.</p>}
          <p className={styles.note}>
            This is an estimate, not a medical test. It reads too high for very lean or muscular people, and it doesn&apos;t work in pregnancy.
            Measuring the same way each month tells you more than any single number.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => onUse(result.percent, { ...body, background: background || null })}>{useLabel}</button>
        </section>
      )}
    </div>
  );
}
