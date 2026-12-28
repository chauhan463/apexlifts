import styles from "./Intro.module.css";

const FEATURES = [
  ["📊", "Precision calories & macros", "Mifflin-St Jeor or Katch-McArdle split by job, training & steps"],
  ["📈", "Adaptive progressive overload", "Double progression & auto-deload recommendations (coming next)"],
  ["🏋️", "Research-backed weekly splits", "Higher-frequency splits chosen for your exact schedule"],
  ["🍽️", "Zero-cost on-device AI ready", "Works instantly in your browser — no sign-up wall to start"],
];

export default function Intro({ onStart, onTryDemo, savedSession, stepNames, onContinue, onStartFresh }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.eyebrow}>Apex.Lifts · AI-Ready Fitness OS</div>

      <h1 className={styles.h1}>
        <span className={styles.line1}>Stop guessing.</span>
        <span className={styles.accent}>Start progressing.</span>
      </h1>

      <p className={styles.sub}>Science-backed. Personally yours.</p>

      <p className={styles.body}>
        Generic plans fail because <strong>you&apos;re not generic.</strong> Get your exact
        maintenance calories, personalised macros, weekly split, and shareable blueprint
        card — <strong>before</strong> creating an account.
      </p>

      <div className={styles.feats}>
        {FEATURES.map(([icon, title, desc]) => (
          <div className={styles.feat} key={title}>
            <span className={styles.featIcon} aria-hidden="true">{icon}</span>
            <div className={styles.featText}>
              <strong>{title}</strong>
              <span>{desc}</span>
            </div>
          </div>
        ))}
      </div>

      {savedSession ? (
        <div className={styles.sessionBanner}>
          <div className={styles.sessionText}>
            <span className={styles.sessionIcon}>⚡</span>
            <span>
              You were on <strong>{stepNames[savedSession.step]}</strong> — pick up where you left off
            </span>
          </div>
          <div className={styles.sessionBtns}>
            <button type="button" className={`btn btn-primary ${styles.cta}`} onClick={onContinue}>
              Continue →
            </button>
            <button type="button" className={`btn btn-ghost ${styles.ctaSecondary}`} onClick={onStartFresh}>
              Start fresh
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.ctaGroup}>
          <button type="button" className={`btn btn-primary ${styles.cta}`} onClick={onStart}>
            Calculate My Plan — Free →
          </button>
          <button type="button" className={`btn btn-ghost ${styles.demoBtn}`} onClick={onTryDemo}>
            ⚡ Try Live Demo (6 Weeks of Data)
          </button>
          <p className={styles.trust}>
            No sign-up required to calculate · Sign in only to save &amp; sync
          </p>
        </div>
      )}
    </div>
  );
}
