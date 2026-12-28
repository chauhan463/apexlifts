import { useState } from "react";
import { getExerciseDemo, isSameExercise } from "../utils/exerciseDemos";
import { findAlternatives, searchExercises } from "../utils/exerciseSearch";
import ShowMeHow from "./ShowMeHow";
import styles from "./AddExercise.module.css";

const FIRST_RESULTS = 6;

// Search for an exercise, watch how it's done, then add it. Anything that isn't
// in the list can still be added under the name typed. With `like`, exercises for
// the same muscle are offered before anything is typed.
export default function AddExercise({ gender, current, like, onAdd, onCancel }) {
  const [text, setText]       = useState("");
  const [showAll, setShowAll] = useState(false);
  const typed   = text.trim();
  const similar = !typed && like ? findAlternatives(like, current) : [];
  const results = typed ? searchExercises(typed) : similar;
  const shown   = showAll ? results : results.slice(0, FIRST_RESULTS);

  return (
    <div className={styles.wrap}>
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); if (typed) onAdd(typed); }}>
        <input
          type="text"
          aria-label="Exercise name or muscle"
          placeholder="Exercise or muscle"
          autoComplete="off"
          enterKeyHint="done"
          value={text}
          onChange={(e) => { setText(e.target.value); setShowAll(false); }}
          autoFocus
        />
        <button type="button" className={styles.link} onClick={onCancel}>Cancel</button>
      </form>

      {!typed && (
        <p className={styles.note}>{similar.length > 0 ? "These work the same muscle:" : 'Try "hip thrust" or "chest".'}</p>
      )}

      {shown.length > 0 && (
        <ul className={styles.list}>
          {shown.map(({ name, muscles }) => {
            const added = current.some((other) => isSameExercise(other, name));
            return (
              <li key={name}>
                <button type="button" className={styles.pick} onClick={() => onAdd(name)}>
                  <span className={styles.name}>{name}</span>
                  <span className={styles.sub}>{added ? "Already in this workout" : muscles.slice(0, 2).join(", ")}</span>
                </button>
                <ShowMeHow name={name} gender={gender} />
              </li>
            );
          })}
        </ul>
      )}
      {results.length > shown.length && (
        <button type="button" className={styles.link} onClick={() => setShowAll(true)}>Show all {results.length}</button>
      )}

      {typed && !getExerciseDemo(typed) && (
        <div className={styles.own}>
          <button type="button" className={styles.link} onClick={() => onAdd(typed)}>+ Add "{typed}"</button>
          <p className={styles.note}>There's no 3D demo for this name. You'll get a video search instead.</p>
        </div>
      )}
    </div>
  );
}
