import { useEffect, useState } from "react";
import { fromKg, toKg } from "../utils/calculations";
import { loadCheckins, saveCheckin } from "../utils/checkins";
import { dateLabel, getLastWeighIn, isUnlikelyChange, recalibrate } from "../utils/recalibrate";

// Everything a weekly check-in needs, for the banner on Home and the tool under Plan.
// Past check-ins load once `active` is true.
export function useCheckIn({ form, results, weighedAt, userId, active, onApply }) {
  const [weight,     setWeight]     = useState("");
  const [calc,       setCalc]       = useState(null);
  const [applied,    setApplied]    = useState(false);
  const [error,      setError]      = useState("");
  const [history,    setHistory]    = useState(null); // null until loaded
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt,    setAttempt]    = useState(0);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    setLoadFailed(false);
    loadCheckins(userId).then(
      (h) => { if (!cancelled) setHistory(h); },
      (e) => { console.error(e); if (!cancelled) setLoadFailed(true); },
    );
    return () => { cancelled = true; };
  }, [active, userId, attempt]);

  const unit      = form.weightUnit;
  const last      = getLastWeighIn(form, weighedAt, history ?? []);
  const lastShown = Math.round(fromKg(last.kg, unit) * 10) / 10;

  const submit = () => {
    const val = parseFloat(weight);
    if (!val || val <= 0) { setError("Enter your current weight."); return; }
    const newKg = toKg(val, unit);
    if (isUnlikelyChange(newKg - last.kg, last.days)) {
      setError(`That's a big change since ${lastShown} ${unit}. Double-check your value.`);
      return;
    }
    setError("");
    setApplied(false);
    setCalc({ ...recalibrate(form, results, newKg, last), weightVal: val });
  };

  const apply = async () => {
    if (!calc) return;
    setApplied(true);
    onApply(calc.weightVal, calc.updated);
    const entry = {
      date:           dateLabel(Date.now()),
      weightVal:      calc.weightVal,
      unit,
      actualChangeKg: calc.actualChangeKg,
      realTDEE:       calc.realTDEE,
      adjustedTarget: calc.updated.targetCals,
      tdeeDiff:       calc.tdeeDiff,
    };
    if (!(await saveCheckin(userId, entry))) {
      setError("Your target is updated, but this check-in couldn't be added to your history.");
      return;
    }
    setHistory((h) => [{ id: `new-${Date.now()}`, ...entry }, ...h]);
  };

  return {
    unit, history, loadFailed, last, lastShown, weight, calc, applied, error,
    changeWeight: (value) => { setWeight(value); setError(""); },
    retry: () => setAttempt((n) => n + 1),
    redo: () => { setCalc(null); setWeight(""); setError(""); },
    submit, apply,
  };
}
