# Apex.Lifts

A nutrition and training tool that estimates your calories and macros, builds a training plan and logs your workouts.

Works without an account. Sign in to keep your data across devices (see [Storage](#storage)).

---

## What it does

**1. Goal-first flow**
Asks what you're training for before collecting your stats — so every number you enter has a purpose.

**2. Calorie & macro estimates**
Uses the Mifflin-St Jeor equation (or Katch-McArdle if you know your body fat %) with separate multipliers for job activity, training frequency, and daily steps. Most apps bundle these together — this one doesn't.

**3. A dashboard, not just a one-off result**
Finish the wizard once and every time you reopen the app you land on a dashboard — today's workout, a line on your last 7 days, and your calorie/protein targets — instead of redoing the calculator.

**4. Research-backed training splits**
Pick your available days and get a weekly split chosen to hit each muscle group ≥2×/week wherever the day count allows (Upper/Lower, Full Body, Push/Pull/Legs — frequency drives hypertrophy more than volume alone, per Schoenfeld et al. 2016), not a generic body-part split.

**5. Workout logging**
Log actual sets, reps, and weight for today's session. Tick each set off as you finish it: only ticked sets are saved and light up the muscle map. Auto-saves as you go, shows what you lifted last time per exercise, and pre-fills weight from your last session so progressive overload doesn't mean retyping everything.

**6. Macro food guide**
Translates your gram targets into real food amounts. Supports vegetarian and non-vegetarian modes, plus a list of Indian staples.

**7. Diet gap analyser**
Enter what you're currently eating — get a specific, honest assessment of what needs to change.

**8. 7-day check-in & TDEE recalibration**
After a week, enter your new weight. The app back-calculates your real TDEE from actual results and adjusts your calorie target automatically.

**9. Session persistence**
Leave mid-way and come back — your progress is saved locally.

**10. Quick log**
Type or say "2 roti, 1 katori dal" or "3x10 incline db press 22.5kg rpe 8", check what was understood, and save. Food fills the calorie and macro bars on Home; sets join today's workout. It reads entries on the device, or with Gemini for signed-in adults if you turn it on.

**11. Body fat estimate**
Combines published formulas (BMI, relative fat mass, US Navy, and a triceps formula made with Asian Indian adults) from an optional tape and optional front and side photos. Photos are measured in the browser with MediaPipe and never uploaded. Sources and accuracy are noted in `src/utils/bodyFat.js`.

---

## Storage

Signed-in people's data is in Supabase, where row-level security limits each person to their own rows: `profiles`, `training_plans`, `workout_logs`, `checkins` and `nutrition_logs`.

Guests' data stays in `localStorage` (`apexlifts_<name>_guest`) and moves into their account when they sign in. Until then, clearing browser data wipes it.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | React 18 (Vite) |
| Styling | CSS Modules |
| Fonts | Syne (headings/display) + DM Sans (body) |
| Storage | Supabase for accounts, `localStorage` for guests |
| Deployment | Vercel |

---

## Local development

```bash
# 1. Clone
git clone https://github.com/chauhan463/apexlifts.git
cd apexlifts

# 2. Install
npm install

# 3. Run
npm run dev
```

### Quick log with Gemini (optional)

Set these in Vercel under Settings → Environment Variables, then redeploy. Never commit the key.

| Variable | What it does |
|---|---|
| `VITE_USE_GEMINI` | Set to `true` to turn Gemini on. It is off by default. |
| `GEMINI_API_KEY` | Lets `api/parse-log.js` read entries with Gemini. Without it, entries are read on the device. |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-3.5-flash-lite`. |

`npm run dev` doesn't run the function, so entries are read on the device locally.

---

## Project structure

```
src/
├── components/
│   ├── Dashboard.jsx             # Returning-user home — today's workout, last 7 days, targets
│   ├── Progress.jsx              # 7/30/90-day analysis, personal records, body weight, recent workouts
│   ├── WorkoutLog.jsx            # Sets/reps/weight logger for today's session
│   ├── Intro.jsx                 # First-time landing screen
│   ├── steps/
│   │   ├── Step3Goal.jsx         # Step 1 — goal selection
│   │   ├── Step1Body.jsx         # Step 2 — body stats
│   │   └── Step2Lifestyle.jsx    # Step 3 — lifestyle & submit
│   └── results/
│       ├── Results.jsx           # Tabbed results shell
│       ├── MacroFoodGuide.jsx    # Food translator (veg/non-veg)
│       ├── TrainingPlan.jsx      # Weekly split builder
│       ├── DietReview.jsx        # Diet gap analyser
│       ├── DeficitBanner.jsx     # Progressive deficit alerts
│       ├── DeficitStep.jsx       # Step-ladder visualiser
│       ├── CheckIn.jsx           # 7-day recalibration tool
│       └── ShareCard.jsx         # Social card generator
├── utils/
│   ├── calculations.js           # BMR, TDEE, macros, recalibration
│   ├── trainingPlan.js           # Split patterns, today's-session lookup, exercise parsing
│   └── workoutLog.js             # Workout log persistence + "last time" lookups
├── constants/
│   └── index.js                  # Goals, jobs, training options, storage keys
└── styles/
    └── global.css                # Design tokens, shared components
```

---

## Calculation methodology

**BMR** — Mifflin-St Jeor (1990) by default:
- Male: `10W + 6.25H − 5A + 5`
- Female: `10W + 6.25H − 5A − 161`

If body fat % is provided, switches to **Katch-McArdle (1975)**:
- `370 + 21.6 × LBM`

**TDEE** — BMR is multiplied by a job activity factor, then training and step bonuses are added as flat kcal:
- `TDEE = BMR × jobMultiplier + trainingBonus + stepsBonus`

**Calorie target** — Goal adjustment applied on top of TDEE:
- Lose fat: 0.25%, 0.5% or 0.75% of body weight a week, whichever pace is chosen, up to 25% of TDEE or 750 kcal a day. Never below 1,400 kcal (women) or 1,600 kcal (everyone else), or TDEE if that's lower
- No deficit for anyone under 18 or with a BMI under 18.5, and only the slow pace under a BMI of 20
- Build muscle: +150 to +300 kcal
- Recomposition: −100 kcal
- Maintain: ±0
- Performance: +150 kcal

**Macros** — Protein is 1.8–2.4g/kg by goal, counting body weight only up to a BMI of 25; fats at 25% of target calories, remainder to carbs.

**TDEE recalibration** — After 7 days:
```
realSurplus  = (actualWeightChange × 7700) / 7
realTDEE     = targetCals − realSurplus
newTarget    = realTDEE + originalOffset
```

**Training split selection** — chosen by day count to maximise per-muscle frequency, not just fill days:

| Days | Split | Why |
|---|---|---|
| 1 | Full Body | Only one session/week — nothing to rotate |
| 2 | Upper / Lower | Max frequency achievable at 2 days |
| 3 | Full Body ×3 | Every-other-day full body — 3×/week per muscle, beats a 1×/week Push/Pull/Legs split |
| 4 | Upper/Lower/Upper/Lower | 2×/week per muscle |
| 5 | Push/Pull/Legs/Upper/Lower | Every muscle ~2×/week |
| 6 | Push/Pull/Legs ×2 | Every muscle 2×/week |
| 7 | Push/Pull/Legs ×2 + Full Body | 2×/week baseline plus a top-up day |

---

## License

MIT
