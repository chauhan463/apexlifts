import { useState, useEffect, useRef } from "react";
import TrainingPlan    from "./TrainingPlan";
import DietReview      from "./DietReview";
import DeficitBanner   from "./DeficitBanner";
import DeficitStep     from "./DeficitStep";
import ShareCard       from "./ShareCard";
import MacroFoodGuide  from "./MacroFoodGuide";
import CheckIn         from "./CheckIn";
import styles          from "./Results.module.css";
import { analyseGoalHistory, getMinimumCals, toUnit } from "../../utils/calculations";

// Each tab and the page it lives on
export const PLAN_TABS = {
  plan: "Training",
  "plan-overview": "Overview",
  "plan-nutrition": "Nutrition",
  "plan-tools": "Tools",
};

// Animates 0 → value on mount — makes the results reveal feel alive
function useCountUp(target, duration = 700) {
  const [value, setValue] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    let raf;
    const start = performance.now();
    const from = first.current ? 0 : value;
    first.current = false;

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out-cubic
      setValue(Math.round(from + (target - from) * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration]);

  return value;
}

// Renders a number that counts up; keeps a leading sign/symbol static (e.g. "+300", "±0")
function CountUp({ value }) {
  const str = String(value);
  const match = str.match(/^([+\-±])?(\d+)$/);
  const animated = useCountUp(match ? Number(match[2]) : 0);
  if (!match) return <>{str}</>;
  return <>{match[1] || ""}{animated.toLocaleString()}</>;
}

export default function Results({
  form,
  results,
  weighedAt,
  userId,
  isGuest,
  isDemo,
  onSaveAccount,
  onRestart,
  onApplyRecalibration,
  onEstimateBodyFat,
  onEditStats,
  page,
  onChangePage,
  isNew, // just finished the questions, so lead with the numbers
}) {
  const tab = PLAN_TABS[page];
  const [menuOpen, setMenuOpen] = useState(false);
  const { tdee, targetCals, proteinG, carbG, fatG } = results;

  // Calorie share per macro (not gram share — fat is 9 kcal/g, protein/carbs are 4)
  const totalKcal = proteinG * 4 + carbG * 4 + fatG * 9 || 1;
  const pPct = Math.round((proteinG * 4 / totalKcal) * 100);
  const cPct = Math.round((carbG * 4 / totalKcal) * 100);
  const macroPct = { p: pPct, c: cPct, f: 100 - pPct - cPct };

  const offset = targetCals - tdee;
  const deficitSurplus = offset === 0 ? "±0" : offset > 0 ? `+${offset}` : String(offset);

  const deficitAnalysis = analyseGoalHistory(form, results);

  return (
    <div className={styles.wrap}>

      {/* ── Hero ── */}
      <div className={styles.hero}>
        <div>
          <h1 className={styles.heading}>{form.name ? `${form.name}'s plan` : "Your plan"}</h1>
          <p className={styles.goal}>{form.goal}</p>
        </div>
        <button
          type="button"
          className={styles.settingsBtn}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          Settings
        </button>
      </div>

      {menuOpen && (
        <div className={styles.settings}>
          <button type="button" onClick={onEditStats}>Edit my stats and goal</button>
          <button type="button" className={styles.danger} onClick={onRestart}>Reset plan</button>
        </div>
      )}

      {/* ── Tabs ── */}
      <div className={styles.tabs}>
        {Object.entries(PLAN_TABS).map(([id, t]) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            className={`${styles.tabBtn} ${tab === t ? styles.tabActive : ""}`}
            onClick={() => onChangePage(id)}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ── Overview ── */}
      {tab === "Overview" && (
        <div className={styles.tabPanel}>
          {deficitAnalysis && <DeficitBanner analysis={deficitAnalysis} />}

          <div className="section-label">Your numbers</div>
          <div className={styles.statsGrid}>
            {[
              { n: targetCals,     u: "kcal / day", l: "Target calories"    },
              { n: tdee,           u: "kcal / day", l: "Maintenance" },
              { n: proteinG,       u: "g / day",    l: "Protein target"     },
              { n: deficitSurplus, u: "kcal / day", l: "vs maintenance"     },
            ].map((s, i) => (
              <div className={styles.statTile} key={i}>
                <div className={styles.statNum}><CountUp value={s.n} /></div>
                <div className={styles.statUnit}>{s.u}</div>
                <div className={styles.statLabel}>{s.l}</div>
              </div>
            ))}
          </div>

          <p className={styles.explain}>
            Maintenance is what your body burns in a day. Eat less than that to lose weight, or more to gain.
          </p>
          {results.calorieLimit === "age" && (
            <p className={styles.explain}>
              You&apos;re under 18, so your target doesn&apos;t go below maintenance. Talk to a doctor before trying to lose weight.
            </p>
          )}
          {results.calorieLimit === "underweight" && (
            <p className={styles.explain}>
              Your weight is below the healthy range for your height, so your target doesn&apos;t go below maintenance.
              Building muscle may be a better goal. If you&apos;re losing weight without trying, or worry about eating, talk to a doctor.
            </p>
          )}
          {form.goal === "Lose fat" && targetCals < tdee && (
            <p className={styles.explain}>
              At this target you&apos;d lose about {toUnit(((tdee - targetCals) * 7) / 7700, form.weightUnit)} a week.
              These numbers are estimates, so check in after a week or two to adjust them.
            </p>
          )}
          {results.calorieLimit === "minimum" && (
            <p className={styles.explain}>
              We stop lowering calories at {getMinimumCals(form).toLocaleString()} kcal, or at maintenance if you burn less than that.
              Talk to a doctor or dietitian before eating less than your target.
            </p>
          )}

          {isNew && (
            <button type="button" className={`btn btn-primary ${styles.next}`} onClick={() => onChangePage("plan")}>
              Next: my training days
            </button>
          )}

          {results.deficitStep && (
            <DeficitStep deficitStep={results.deficitStep} tdee={tdee} goal={form.goal} />
          )}

          <div className="section-label" style={{ marginTop: 16 }}>Macro breakdown</div>

          {/* Calorie-share proportion bar — protein/carbs/fat by kcal, not grams */}
          <div className={styles.macroBar} role="img" aria-label={`${macroPct.p}% protein, ${macroPct.c}% carbs, ${macroPct.f}% fat by calories`}>
            <div className={`${styles.macroBarSeg} ${styles.p}`} style={{ flexBasis: `${macroPct.p}%` }} />
            <div className={`${styles.macroBarSeg} ${styles.c}`} style={{ flexBasis: `${macroPct.c}%` }} />
            <div className={`${styles.macroBarSeg} ${styles.f}`} style={{ flexBasis: `${macroPct.f}%` }} />
          </div>

          <div className={styles.macrosGrid}>
            {[
              { cls: "p", g: proteinG, nm: "Protein",       kcal: proteinG * 4, pct: macroPct.p },
              { cls: "c", g: carbG,    nm: "Carbohydrates", kcal: carbG * 4,    pct: macroPct.c },
              { cls: "f", g: fatG,     nm: "Fats",          kcal: fatG * 9,     pct: macroPct.f },
            ].map((m) => (
              <div className={`${styles.macroTile} ${styles[m.cls]}`} key={m.cls}>
                <div className={styles.macroG}><CountUp value={m.g} />g</div>
                <div className={styles.macroNm}>{m.nm} · {m.pct}%</div>
                <div className={styles.macroKc}>{m.kcal} kcal</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Nutrition ── */}
      {tab === "Nutrition" && (
        <div className={styles.tabPanel}>
          <MacroFoodGuide proteinG={proteinG} carbG={carbG} fatG={fatG} />
          <hr className="divider" />
          <DietReview form={form} results={results} />
        </div>
      )}

      {/* ── Training ── */}
      {tab === "Training" && (
        <div className={styles.tabPanel}>
          <TrainingPlan form={form} results={results} userId={userId} />
        </div>
      )}

      {/* ── Tools ── */}
      {tab === "Tools" && (
        <div className={styles.tabPanel}>
          <CheckIn form={form} results={results} weighedAt={weighedAt} userId={userId} onApplyRecalibration={onApplyRecalibration} />
          <hr className="divider" />
          <div className="section-label">Body fat estimate</div>
          {form.bodyFat && <p className={styles.explain}>Saved: about {form.bodyFat}%</p>}
          <button type="button" className="btn btn-ghost" onClick={onEstimateBodyFat}>
            {form.bodyFat ? "Estimate it again" : "Estimate my body fat"}
          </button>
          <hr className="divider" />
          <ShareCard form={form} results={results} />
        </div>
      )}

      {(isGuest || isDemo) && onSaveAccount && (
        <div className={styles.footer}>
          <button type="button" className="btn btn-ghost" onClick={onSaveAccount}>
            {isDemo ? "Create my own plan" : "Save my plan to an account"}
          </button>
        </div>
      )}
    </div>
  );
}