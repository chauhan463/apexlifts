import { calculateAll } from "./calculations";
import { DAYS } from "../constants";

export const DEMO_USER_ID = "demo";
export const GUEST_USER_ID = "guest";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isoDaysAgo(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function labelDaysAgo(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function weekdayDaysAgo(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return DAY_LABELS[d.getDay()];
}

export function buildDemoSeed() {
  const form = {
    name: "Arjun",
    age: "25",
    gender: "Male",
    bodyFat: "17.2",
    heightVal: "177",
    heightUnit: "cm",
    weightVal: "76.4",
    weightUnit: "kg",
    job: "Office / Remote",
    jobMultiplier: 1.2,
    trainingFreq: "3–4× / week",
    trainingBonus: 200,
    steps: "7,500–10,000",
    stepsBonus: 150,
    goal: "Recomposition",
    cutDuration: 6,
    weightLost: "",
  };

  const results = calculateAll(form);
  const profile = { form, results, savedAt: Date.now() - 7 * 86400000 }; // the latest check-in, so another is due

  const selectedDays = ["Mon", "Tue", "Thu", "Fri"];
  const sessions = [
    {
      day: "Mon",
      session: {
        name: "Upper A — Strength",
        exercises: ["Bench Press 4×6", "Barbell Row 4×8", "Incline Dumbbell Press 3×10", "Lateral Raises 3×15", "Tricep Pushdown 3×12"],
      },
    },
    {
      day: "Tue",
      session: {
        name: "Lower A — Squat Focus",
        exercises: ["Squat 4×6", "Romanian Deadlift 3×8", "Leg Press 3×12", "Leg Curl 3×12", "Calf Raises 4×15"],
      },
    },
    {
      day: "Thu",
      session: {
        name: "Upper B — Hypertrophy",
        exercises: ["Overhead Press 3×8", "Weighted Pull-Ups 3×6", "Incline Dumbbell Press 3×10", "Seated Cable Row 3×12", "Barbell Curl 3×10"],
      },
    },
    {
      day: "Fri",
      session: {
        name: "Lower B — Posterior",
        exercises: ["Romanian Deadlift 4×8", "Squat 3×8", "Walking Lunges 3×12", "Leg Curl 3×12", "Calf Raises 4×15"],
      },
    },
  ];

  // Ensure today's day shows an active session when reviewers explore the app.
  const todayLabel = DAY_LABELS[new Date().getDay()];
  const planDays = selectedDays.includes(todayLabel)
    ? selectedDays
    : DAYS.filter((d) => ["Mon", "Wed", "Fri", todayLabel].includes(d));
  const planSessions = planDays.map((day, idx) => ({
    day,
    session: sessions[idx % sessions.length].session,
  }));

  const plan = {
    goal: form.goal,
    selectedDays: planDays,
    sessions: planSessions,
    builtAt: Date.now() - 42 * 86400000,
  };

  // 6 weeks of progressive check-ins (newest first)
  const checkins = [
    { id: "demo-c6", date: labelDaysAgo(7),  weightVal: 76.4, unit: "kg", actualChangeKg: -0.2, realTDEE: 2540, adjustedTarget: 2440, tdeeDiff: -10, bodyFatPct: 17.2 },
    { id: "demo-c5", date: labelDaysAgo(14),  weightVal: 76.6, unit: "kg", actualChangeKg: -0.3, realTDEE: 2575, adjustedTarget: 2475, tdeeDiff: 25,  bodyFatPct: 17.5 },
    { id: "demo-c4", date: labelDaysAgo(21), weightVal: 76.9, unit: "kg", actualChangeKg: -0.3, realTDEE: 2560, adjustedTarget: 2460, tdeeDiff: 10,  bodyFatPct: 17.9 },
    { id: "demo-c3", date: labelDaysAgo(28), weightVal: 77.2, unit: "kg", actualChangeKg: -0.4, realTDEE: 2600, adjustedTarget: 2500, tdeeDiff: 50,  bodyFatPct: 18.3 },
    { id: "demo-c2", date: labelDaysAgo(35), weightVal: 77.6, unit: "kg", actualChangeKg: -0.5, realTDEE: 2610, adjustedTarget: 2510, tdeeDiff: 60,  bodyFatPct: 18.7 },
    { id: "demo-c1", date: labelDaysAgo(42), weightVal: 78.1, unit: "kg", actualChangeKg: -0.4, realTDEE: 2580, adjustedTarget: 2480, tdeeDiff: 30,  bodyFatPct: 19.1 },
  ];

  // 6 weeks of workout logs (newest first, 12 realistic progressive sessions)
  const workoutLogs = [];
  for (let w = 0; w < 6; w++) {
    const progress = 5 - w; // 0 in week 1 -> 5 in week 6
    const upperDaysAgo = w * 7 + 3;
    const lowerDaysAgo = w * 7 + 1;

    workoutLogs.push({
      date: isoDaysAgo(lowerDaysAgo),
      dateLabel: labelDaysAgo(lowerDaysAgo),
      day: weekdayDaysAgo(lowerDaysAgo),
      sessionName: "Lower A — Squat Focus",
      goal: form.goal,
      loggedAt: Date.now() - lowerDaysAgo * 86400000,
      exercises: [
        { name: "Squat", sets: [{ reps: 6, weight: 80 + progress * 2.5, done: true }, { reps: 6, weight: 80 + progress * 2.5, done: true }, { reps: 6, weight: 80 + progress * 2.5, done: true }, { reps: 6, weight: 80 + progress * 2.5, done: true }] },
        { name: "Romanian Deadlift", sets: [{ reps: 8, weight: 70 + progress * 2.5, done: true }, { reps: 8, weight: 70 + progress * 2.5, done: true }, { reps: 8, weight: 70 + progress * 2.5, done: true }] },
        { name: "Leg Press", sets: [{ reps: 12, weight: 140 + progress * 5, done: true }, { reps: 12, weight: 140 + progress * 5, done: true }, { reps: 12, weight: 140 + progress * 5, done: true }] },
      ],
    });

    workoutLogs.push({
      date: isoDaysAgo(upperDaysAgo),
      dateLabel: labelDaysAgo(upperDaysAgo),
      day: weekdayDaysAgo(upperDaysAgo),
      sessionName: "Upper A — Strength",
      goal: form.goal,
      loggedAt: Date.now() - upperDaysAgo * 86400000,
      exercises: [
        { name: "Bench Press", sets: [{ reps: 6, weight: 65 + progress * 2.5, done: true }, { reps: 6, weight: 65 + progress * 2.5, done: true }, { reps: 6, weight: 65 + progress * 2.5, done: true }, { reps: 6, weight: 65 + progress * 2.5, done: true }] },
        { name: "Barbell Row", sets: [{ reps: 8, weight: 60 + progress * 2.5, done: true }, { reps: 8, weight: 60 + progress * 2.5, done: true }, { reps: 8, weight: 60 + progress * 2.5, done: true }] },
        { name: "Incline Dumbbell Press", sets: [{ reps: 10, weight: 20 + Math.floor(progress / 2) * 2.5, done: true }, { reps: 10, weight: 20 + Math.floor(progress / 2) * 2.5, done: true }, { reps: 10, weight: 20 + Math.floor(progress / 2) * 2.5, done: true }] },
      ],
    });
  }

  // Sort newest first
  workoutLogs.sort((a, b) => (a.date < b.date ? 1 : -1));

  const food = (name, amount, kcal, protein, carbs, fat, i) => ({
    id: `demo-f${i}`, date: isoDaysAgo(0), name, amount, kcal, protein, carbs, fat, source: "local", loggedAt: Date.now() - i * 60000,
  });
  const nutrition = [
    food("Whey protein", "1 scoop", 125, 24.9, 3, 1.5, 1),
    food("Roti", "2 pieces", 236, 7.2, 45.6, 2.8, 2),
    food("Whole eggs", "3 pieces", 215, 18.9, 1.1, 14.3, 3),
  ];

  return { profile, plan, checkins, workoutLogs, nutrition };
}
