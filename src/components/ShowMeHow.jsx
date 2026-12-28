import { useRef, useState } from "react";
import { getExerciseDemo } from "../utils/exerciseDemos";
import styles from "./ShowMeHow.module.css";

// Button that opens the 3D demo. The 3D code is only downloaded on the first tap.
// Renders nothing for exercises without a demo.
export default function ShowMeHow({ name, gender }) {
  const [Demo, setDemo]     = useState(null);
  const [open, setOpen]     = useState(false);
  const [status, setStatus] = useState("idle"); // "idle" | "loading" | "failed"
  const triggerRef = useRef(null);
  const demo = getExerciseDemo(name);
  if (!demo) return null;

  const handleOpen = async () => {
    if (Demo) { setOpen(true); return; }
    setStatus("loading");
    try {
      const module = await import("./ExerciseDemo");
      setDemo(() => module.default);
      setOpen(true);
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  };

  const handleClose = () => {
    setOpen(false);
    // After the dialog is gone, put keyboard focus back where it was.
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        onClick={handleOpen}
        disabled={status === "loading"}
        aria-label={`Show me how: ${name}`}
      >
        <span aria-hidden="true">▶</span> {status === "loading" ? "Opening…" : "Show me how"}
      </button>
      {status === "failed" && (
        <span className={styles.failed} role="alert">Couldn't open the demo. Tap to try again.</span>
      )}
      {open && Demo && (
        <Demo name={name} demo={demo} initialSex={gender === "Female" ? "female" : "male"} onClose={handleClose} />
      )}
    </>
  );
}
