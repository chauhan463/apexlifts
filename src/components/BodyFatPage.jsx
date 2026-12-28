import BodyFat from "./BodyFat";
import styles from "./results/Results.module.css";

export default function BodyFatPage({ form, onUse, onBack }) {
  return (
    <div className={styles.wrap}>
      <button type="button" className={styles.back} onClick={onBack}>← Tools</button>
      <h1 className={styles.heading}>Body fat estimate</h1>
      {form.bodyFat && <p className={styles.explain}>Saved: about {form.bodyFat}%</p>}
      <BodyFat form={form} useLabel="Use in my calories" onUse={onUse} />
    </div>
  );
}
