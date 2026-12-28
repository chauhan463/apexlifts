import { useState } from "react";
import { fromKg } from "../../utils/calculations";
import { explainCheckIn, dateLabel, MIN_DAYS } from "../../utils/recalibrate";
import { useCheckIn } from "../../hooks/useCheckIn";
import LoadError from "../LoadError";
import styles from "./CheckIn.module.css";

function fmt(n, dec = 2) {
  const s = Math.abs(n).toFixed(dec);
  return n >= 0 ? `+${s}` : `−${s}`;
}

function fmtKcal(n) {
  return n >= 0 ? `+${Math.abs(n)}` : `−${Math.abs(n)}`;
}

export default function CheckIn({ form, results, weighedAt, userId, onApplyRecalibration }) {
  const [open, setOpen] = useState(false);
  const {
    unit, history, loadFailed, last, lastShown, weight, calc, applied, error,
    changeWeight, retry, redo, submit, apply,
  } = useCheckIn({ form, results, weighedAt, userId, active: open, onApply: onApplyRecalibration });
  const checkins = history ?? [];
  const nextDate  = dateLabel(new Date(weighedAt).setDate(new Date(weighedAt).getDate() + MIN_DAYS));

  const describeOffset = (offset) =>
    offset === 0 ? "maintenance target" : `${fmtKcal(offset)} kcal ${offset < 0 ? "deficit" : "surplus"}`;
  const offsetLabel = describeOffset(results.targetCals - results.tdee);

  return (
    <div className={styles.wrap}>
      <button className={styles.toggle} onClick={() => setOpen((o) => !o)}>
        <div className={styles.toggleLeft}>
          <span className={styles.toggleTitle}>7-Day Check-In</span>
          <span className={styles.toggleSub}>
            {checkins.length > 0
              ? `${checkins.length} check-in${checkins.length > 1 ? "s" : ""} recorded — come back weekly to track adaptation`
              : "Weigh in after 7 days to fine-tune your calories"}
          </span>
        </div>
        <span className={styles.toggleChevron}>{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className={styles.body}>

          {/* ── Input panel ── */}
          {loadFailed && !history ? (
            <LoadError what="your check-ins" onRetry={retry} />
          ) : !history ? (
            <p>Loading…</p>
          ) : !calc && last.days < MIN_DAYS ? (
            <p>
              Your last weigh-in was {last.days === 0 ? "today" : last.days === 1 ? "yesterday" : `${last.days} days ago`}, at {lastShown} {unit}.
              Weigh in again from <strong>{nextDate}</strong>. Before that, the scale mostly shows water.
            </p>
          ) : !calc ? (
            <>
              <div className={styles.howTo}>
                <span className={styles.howToIcon}>⏰</span>
                <span>
                  Weigh yourself <strong>first thing in the morning</strong>, after the bathroom,
                  before eating — same conditions as your last weigh-in.
                  Daily fluctuations of ±1–2 {unit} are normal (water, sodium, glycogen).
                  One consistent reading is what matters.
                </span>
              </div>

              <div className={styles.expectRow}>
                <span>At your {offsetLabel}, expect</span>
                <span className={styles.expectVal}>
                  {fmt(fromKg(((results.targetCals - results.tdee) * last.days) / 7700, unit))} {unit} over {last.days} days
                </span>
              </div>

              <div className={styles.inputBlock}>
                <div className={styles.startRef}>
                  <span className={styles.startRefLabel}>Last weigh-in, {last.days} days ago</span>
                  <span className={styles.startRefVal}>{lastShown} {unit}</span>
                </div>
                <div className={styles.inputLabel}>Your weight today ({unit})</div>
                <div className={styles.inputRow}>
                  <div className={styles.inputWrap}>
                    <input
                      type="number"
                      placeholder={String(lastShown)}
                      value={weight}
                      onChange={(e) => changeWeight(e.target.value)}
                      className={styles.input}
                    />
                    <span className={styles.inputUnit}>{unit}</span>
                  </div>
                  <button className={`btn btn-primary ${styles.btn}`} onClick={submit}>
                    Calculate →
                  </button>
                </div>
                {error && <div className={styles.err}>{error}</div>}
              </div>
            </>
          ) : (
            /* ── Result panel ── */
            <div className={styles.result}>

              {/* Working */}
              <div className={styles.working}>
                <div className={styles.workingTitle}>The maths</div>
                <div className={styles.workingRows}>
                  <div className={styles.workingRow}>
                    <span>You ate</span>
                    <span>{calc.oldTarget.toLocaleString()} kcal/day × {calc.days} days = <strong>{(calc.oldTarget * calc.days).toLocaleString()} kcal</strong></span>
                  </div>
                  <div className={styles.workingRow}>
                    <span>Expected change</span>
                    <span>{fmt(fromKg(calc.expectedChangeKg, unit))} {unit} at your {describeOffset(calc.oldTarget - calc.oldTDEE)}</span>
                  </div>
                  <div className={styles.workingRow}>
                    <span>Actual change</span>
                    <span className={styles.orange}><strong>{fmt(fromKg(calc.actualChangeKg, unit))} {unit}</strong></span>
                  </div>
                  <div className={`${styles.workingRow} ${styles.workingCalc}`}>
                    <span>Real deficit/surplus</span>
                    <span>{fmt(calc.actualChangeKg)} kg × 7,700 ÷ {calc.days} = <strong>{fmtKcal(calc.realOffset)} kcal/day</strong></span>
                  </div>
                  <div className={`${styles.workingRow} ${styles.workingCalc}`}>
                    <span>Real daily burn</span>
                    <span>{calc.oldTarget} − ({fmtKcal(calc.realOffset)}) = <strong className={styles.orange}>{calc.realTDEE.toLocaleString()} kcal</strong></span>
                  </div>
                </div>
              </div>

              {/* Verdict */}
              <div className={styles.verdict}>
                <div className={styles.verdictLeft}>
                  <div className={styles.verdictLabel}>Current estimate</div>
                  <div className={styles.verdictNum}>{calc.oldTDEE.toLocaleString()}</div>
                  <div className={styles.verdictUnit}>kcal maintenance</div>
                </div>
                <div className={styles.verdictArrow}>
                  <span className={calc.tdeeDiff === 0 ? styles.green : styles.amber}>
                    {calc.tdeeDiff === 0 ? "=" : fmtKcal(calc.tdeeDiff) + " kcal"}
                  </span>
                </div>
                <div className={styles.verdictRight}>
                  <div className={styles.verdictLabel}>Your real daily burn</div>
                  <div className={`${styles.verdictNum} ${styles.orange}`}>{calc.realTDEE.toLocaleString()}</div>
                  <div className={styles.verdictUnit}>kcal maintenance</div>
                </div>
              </div>

              {/* New target */}
              <div className={styles.newTarget}>
                <div className={styles.newTargetLabel}>New daily target ({describeOffset(calc.updated.targetCals - calc.updated.tdee)})</div>
                <div className={styles.newTargetNum}>{calc.updated.targetCals.toLocaleString()} <span>kcal / day</span></div>
                <p className={styles.newTargetNote}>
                  {explainCheckIn(calc)}
                </p>
                <p className={styles.noiseWarning}>
                  ⚠ A short stretch of data includes water-weight noise. If this adjustment feels large, do another check-in next week before changing your diet.
                </p>
              </div>

              {applied ? (
                <div className={styles.appliedBadge}>
                  ✓ Target updated to {calc.updated.targetCals} kcal
                </div>
              ) : (
                <button className={`btn btn-primary ${styles.applyBtn}`} onClick={apply}>
                  Apply — update my target to {calc.updated.targetCals} kcal
                </button>
              )}

              {error && <div className={styles.err}>{error}</div>}
              {!applied && (
                <button className={`btn btn-ghost ${styles.redo}`} onClick={redo}>
                  ← Re-enter weight
                </button>
              )}
            </div>
          )}

          {/* ── History table ── */}
          {checkins.length > 0 && (
            <div className={styles.histSection}>
              <div className={styles.histTitle}>Check-in history</div>
              <div className={styles.histTable}>
                <div className={`${styles.histRow} ${styles.histHead}`}>
                  <span>Date</span>
                  <span>Weight</span>
                  <span>Real daily burn</span>
                  <span>Target</span>
                  <span>Drift</span>
                </div>
                {checkins.map((h) => (
                  <div className={styles.histRow} key={h.id}>
                    <span>{h.date}</span>
                    <span>{h.weightVal} {h.unit}</span>
                    <span>{h.realTDEE.toLocaleString()}</span>
                    <span>{h.adjustedTarget.toLocaleString()}</span>
                    <span className={h.tdeeDiff < -30 ? styles.amber : h.tdeeDiff > 30 ? styles.green : styles.muted}>
                      {h.tdeeDiff === 0 ? "±0" : fmtKcal(h.tdeeDiff)} kcal
                    </span>
                  </div>
                ))}
              </div>
              <p className={styles.histNote}>
                Watch the "Drift" column over time — a consistent negative drift signals metabolic adaptation.
              </p>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
