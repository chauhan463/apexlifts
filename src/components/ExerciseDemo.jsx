import { useEffect, useRef, useState } from "react";
import { ExercisePlayer } from "../vendor/exercise-player";
import styles from "./ShowMeHow.module.css";

const DATA_URL = `${import.meta.env.BASE_URL}exercise-demos`;
const SPEEDS = [1, 0.5, 0.25];

export default function ExerciseDemo({ name, demo, initialSex, onClose }) {
  const dialogRef = useRef(null);
  const canvasRef = useRef(null);
  const playerRef = useRef(null);

  const [sex, setSex]         = useState(initialSex);
  const [status, setStatus]   = useState("loading"); // "loading" | "ready" | "failed"
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [speed, setSpeed]     = useState(1);
  const [mistake, setMistake] = useState(null); // index into demo.mistakes
  const [wrong, setWrong]     = useState(true); // for a mistake: show it, or the right form from the same angle

  // showModal gives focus trapping, Escape and a layer above everything else.
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    let current = true;
    let player = null;
    setStatus("loading");
    try {
      player = new ExercisePlayer(canvasRef.current, { data: DATA_URL, accent: 0xff5c00 });
      playerRef.current = player;
      player.load(demo.id, sex, demo.muscles.map(([, share]) => share)).then(
        (loaded) => { if (current && loaded) setStatus("ready"); },
        () => { if (current) setStatus("failed"); },
      );
    } catch {
      setStatus("failed"); // no WebGL on this device
    }
    return () => {
      current = false;
      playerRef.current = null;
      player?.dispose();
    };
  }, [demo, sex, attempt]);

  // Apply the controls once a body is loaded, and again whenever they change.
  useEffect(() => {
    const player = playerRef.current;
    if (status !== "ready" || !player) return;
    if (mistake === null) player.compare(null);
    else {
      const [id, region] = demo.mistakes[mistake];
      player.compare({ id, region }, wrong);
    }
  }, [status, demo, mistake, wrong]);

  useEffect(() => {
    const player = playerRef.current;
    if (status !== "ready" || !player) return;
    player.speed = speed;
    if (playing) player.play(); else player.pause();
  }, [status, playing, speed]);

  const pickForm = (index) => { setMistake(index); setWrong(true); };
  const chip = (on) => `${styles.chip}${on ? ` ${styles.chipOn}` : ""}`;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label={`How to do: ${name}`}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === dialogRef.current) onClose(); }}
    >
      <div className={styles.body}>
        <div className={styles.head}>
          <div>
            <h2 className={styles.title}>{name}</h2>
            {demo.title.toLowerCase() !== name.toLowerCase() && <p className={styles.sub}>Shown: {demo.title}</p>}
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className={styles.stage}>
          {/* A new canvas per load: a disposed WebGL canvas can't always be reused. */}
          <canvas
            key={`${sex}-${attempt}`}
            ref={canvasRef}
            className={styles.canvas}
            role="img"
            aria-label={`3D animation of ${demo.title}`}
          />
          {status === "loading" && <p className={styles.overlay} role="status">Loading 3D demo…</p>}
          {status === "failed" && (
            <div className={styles.overlay} role="alert">
              <p>Couldn't load the 3D demo.</p>
              <button type="button" className={styles.chip} onClick={() => setAttempt((n) => n + 1)}>Try again</button>
            </div>
          )}
          {status === "ready" && mistake !== null && (
            <span className={`${styles.verdict} ${wrong ? styles.bad : styles.good}`}>{wrong ? "✕ Mistake" : "✓ Correct"}</span>
          )}
        </div>
        <p className={styles.hint}>Drag to turn · pinch or scroll to zoom</p>

        <div className={styles.row}>
          <button type="button" className={styles.chip} onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</button>
          <button
            type="button"
            className={styles.chip}
            onClick={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])}
            aria-label={`Speed ${speed}×, tap to change`}
          >
            {speed}× speed
          </button>
          <button type="button" className={styles.chip} onClick={() => setSex((s) => (s === "male" ? "female" : "male"))}>
            {sex === "male" ? "Show female" : "Show male"}
          </button>
        </div>

        <h3 className={styles.label}>Form</h3>
        <div className={styles.row}>
          <button type="button" className={chip(mistake === null)} aria-pressed={mistake === null} onClick={() => setMistake(null)}>
            Correct form
          </button>
          {demo.mistakes.map(([id, , label], i) => (
            <button type="button" key={id} className={chip(mistake === i)} aria-pressed={mistake === i} onClick={() => pickForm(i)}>
              {label}
            </button>
          ))}
        </div>
        {mistake !== null && (
          <button type="button" className={styles.compare} onClick={() => setWrong((w) => !w)}>
            {wrong ? "Show how to fix it" : "Show the mistake again"}
          </button>
        )}

        <h3 className={styles.label}>Muscles, hardest worked first</h3>
        <p className={styles.muscles}>
          {[...demo.muscles].sort((a, b) => b[1] - a[1]).map(([muscle]) => muscle).join(", ")}
        </p>

        <p className={styles.credit}>
          General guidance, not medical advice. 3D by TalktoFit.{" "}
          <a href={`${DATA_URL}/LICENSES.txt`} target="_blank" rel="noreferrer">Credits and licences</a>
        </p>
      </div>
    </dialog>
  );
}
