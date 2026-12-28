import { useState, useEffect, useCallback, useRef } from "react";
import { useRoute } from "./hooks/useRoute";
import { supabase, isSupabaseConfigured } from "./lib/supabaseClient";
import { loadProfile, saveProfile, deleteProfile } from "./utils/profile";
import { moveGuestData } from "./utils/moveGuestData";
import { savePlan } from "./utils/trainingPlan";
import { saveWorkoutLog } from "./utils/workoutLog";
import { saveCheckin } from "./utils/checkins";
import { buildDemoSeed, DEMO_USER_ID, GUEST_USER_ID } from "./utils/demoData";
import Header          from "./components/Header";
import Footer          from "./components/Footer";
import ProgressBar     from "./components/ProgressBar";
import ConfirmModal    from "./components/ConfirmModal";
import Toast           from "./components/Toast";
import Auth            from "./components/Auth";
import ResetPassword   from "./components/ResetPassword";
import Intro           from "./components/Intro";
import Dashboard       from "./components/Dashboard";
import Progress        from "./components/Progress";
import LoadError       from "./components/LoadError";
import WorkoutLog      from "./components/WorkoutLog";
import BodyFatPage     from "./components/BodyFatPage";
import StepGoal        from "./components/steps/Step3Goal";
import StepBody        from "./components/steps/Step1Body";
import StepLifestyle   from "./components/steps/Step2Lifestyle";
import Results, { PLAN_TABS } from "./components/results/Results";

import { calculateAll, applyCalorieLimit } from "./utils/calculations";

import "./styles/global.css";
import styles from "./App.module.css";

const SESSION_KEY = "apexlifts_session";
const DEMO_KEY = "apexlifts_demo_open"; // set while the demo is open in this browser tab

const INITIAL_FORM = {
  name: "", age: "", gender: "Male", bodyFat: "",
  heightVal: "", heightUnit: "cm",
  weightVal: "", weightUnit: "kg",
  job: "Office / Remote",      jobMultiplier: 1.2,
  trainingFreq: "3–4× / week", trainingBonus: 200,
  steps: "7,500–10,000",       stepsBonus: 150,
  goal: "",
  cutDuration: undefined,
  weightLost: "",
  pace: "steady",
};

const STEP_NAMES = { 1: "Your Goal", 2: "Your Body", 3: "Your Lifestyle" };
const STEP_PAGES = { 1: "goal", 2: "body", 3: "lifestyle" };
const STEPS = { goal: 1, body: 2, lifestyle: 3 };

const TITLES = {
  goal: "Your goal", body: "Your body", lifestyle: "Your lifestyle",
  workout: "Workout", progress: "Progress", "body-fat": "Body fat estimate", "sign-in": "Sign in",
  plan: "Training plan", "plan-overview": "Your numbers", "plan-nutrition": "Nutrition", "plan-tools": "Tools",
};
const HOME_TITLE = document.title;

const isPlanPage = (page) => page in PLAN_TABS;
const needsProfile = (page) => isPlanPage(page) || ["workout", "progress", "body-fat"].includes(page);

// Questions someone started but didn't finish
function readSavedSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY));
    if (s?.step >= 1 && s?.step <= 3 && s?.form) return s;
  } catch { /* storage unavailable */ }
  return null;
}

// The demo's profile, if the demo was open when the page was refreshed
function readOpenDemo() {
  try {
    if (!sessionStorage.getItem(DEMO_KEY)) return null;
    return JSON.parse(localStorage.getItem(`apexlifts_profile_${DEMO_USER_ID}`));
  } catch {
    return null;
  }
}

export default function App() {
  const { page, from, go } = useRoute();
  const pageRef = useRef(page);
  pageRef.current = page;

  // ── Auth ──
  const [session,          setSession]          = useState(null);
  const [authLoading,      setAuthLoading]      = useState(isSupabaseConfigured);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [authReason,       setAuthReason]       = useState("");

  // ── Demo / Guest modes ──
  const [openDemo]                              = useState(readOpenDemo);
  const [isDemo,           setIsDemo]           = useState(!!openDemo);

  // ── UI feedback ──
  const [toast,            setToast]            = useState("");
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const showToast = useCallback((msg) => setToast(msg), []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      if (event === "PASSWORD_RECOVERY") setPasswordRecovery(true);
      if (event === "SIGNED_IN" && newSession) {
        setAuthReason("");
        setIsDemo(false);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const realUserId = session?.user?.id ?? null;
  const activeUserId = isDemo ? DEMO_USER_ID : (realUserId || GUEST_USER_ID);
  const isGuest = !realUserId && !isDemo;

  // ── App state ──
  // Refreshing in the middle of the questions carries on with the same answers.
  const [restored]                      = useState(() => (page in STEPS ? readSavedSession() : null));
  const [savedSession, setSavedSession] = useState(() => (page in STEPS ? null : readSavedSession()));
  const hasTyped = useRef(!!restored);
  const [form,         setForm]         = useState(restored?.form ?? openDemo?.form ?? INITIAL_FORM);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState("");
  const [profile,        setProfile]        = useState(openDemo);
  const [loadedFor,      setLoadedFor]      = useState(openDemo ? DEMO_USER_ID : null); // whose profile this is
  const profileLoading = loadedFor !== activeUserId;
  const [profileFailed,  setProfileFailed]  = useState(false);
  const [loadAttempt,    setLoadAttempt]    = useState(0);
  const [isNewPlan,      setIsNewPlan]      = useState(false); // just finished the questions

  // Load profile whenever active account/mode changes (including guest localStorage or signed-in Supabase).
  useEffect(() => {
    if (isDemo || authLoading) return; // the demo is loaded in handleTryDemo
    let cancelled = false;
    setLoadedFor(null);
    setProfileFailed(false);
    (async () => {
      let loaded = await loadProfile(activeUserId);

      // If user just signed in and had created a guest plan beforehand, migrate it seamlessly.
      if (realUserId && !loaded) {
        const moved = await moveGuestData(realUserId);
        if (moved) {
          loaded = moved.profile;
          if (!cancelled) {
            showToast(moved.ok ? "Your plan and workouts are in your account ✓" : "Some data couldn't be saved. Reload to try again.");
          }
        }
      }

      if (cancelled) return;
      // Targets saved by older versions may be lower than we now allow.
      if (loaded) loaded = { ...loaded, results: applyCalorieLimit(loaded.form, loaded.results) };
      setProfile(loaded);
      // Don't replace answers that are being typed.
      if (loaded && !(hasTyped.current && pageRef.current in STEPS)) setForm(loaded.form);
      setLoadedFor(activeUserId);
    })().catch((e) => {
      console.error(e);
      if (cancelled) return;
      setProfileFailed(true);
      setLoadedFor(activeUserId);
    });
    return () => { cancelled = true; };
  }, [activeUserId, realUserId, isDemo, authLoading, showToast, loadAttempt]);

  // Lets a refresh stay in the demo.
  useEffect(() => {
    try {
      if (isDemo) sessionStorage.setItem(DEMO_KEY, "1");
      else sessionStorage.removeItem(DEMO_KEY);
    } catch { /* storage unavailable */ }
  }, [isDemo]);

  // Leave addresses that can't be shown, such as a plan link without a plan.
  useEffect(() => {
    if (authLoading) return; // the address may still hold a sign-in link's code
    const redirect = (to) => go(to, { replace: true });
    if (!page) redirect("home");
    else if (page === "sign-in") { if (realUserId) redirect(from ?? "home"); }
    else if (profileLoading || profileFailed) return;
    else if (needsProfile(page) && !profile) redirect("home");
    else if (["body", "lifestyle"].includes(page) && !form.goal) redirect("goal");
    else if (page === "lifestyle" && !(form.age && form.heightVal && form.weightVal)) redirect("body");
  }, [authLoading, page, from, go, realUserId, profileLoading, profileFailed, profile, form]);

  // Start each screen at the top instead of wherever the last one was scrolled.
  // Plan tabs share a screen, so they stay where they are.
  const screen = isPlanPage(page) ? "plan" : page;
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [screen]);

  useEffect(() => { document.title = TITLES[page] ? `${TITLES[page]} · Apex.Lifts` : HOME_TITLE; }, [page]);

  // Persist the in-progress wizard session locally
  const step = STEPS[page] ?? 0;
  useEffect(() => {
    if (!step || !form.goal) return; // nothing answered yet
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ form, step }));
    } catch { /* storage unavailable */ }
  }, [form, step]);

  const updateForm = (key, value) => {
    hasTyped.current = true;
    setForm((f) => ({ ...f, [key]: value }));
  };

  const progress = step ? (step / 3) * 100 : ["home", "sign-in"].includes(page) ? 0 : 100;

  const handleCalculate = () => {
    setError("");
    setLoading(true);
    setTimeout(async () => {
      try {
        const calc = calculateAll(form);
        const newProfile = { form, results: calc, savedAt: Date.now() };
        const saved = await saveProfile(activeUserId, newProfile);
        if (!saved && realUserId) {
          setError("Couldn't save your plan. Check your connection, then try again.");
          setLoading(false);
          return;
        }
        setProfile(newProfile);
        hasTyped.current = false;
        localStorage.removeItem(SESSION_KEY);
        setIsNewPlan(true);
        go("plan-overview", { replace: true });
        showToast(realUserId ? "Plan saved ✓" : saved ? "Your plan is ready ✓" : "This browser can't store your plan, so it will be lost when you close it.");
      } catch {
        setError("Something went wrong — please check your inputs.");
      }
      setLoading(false);
    }, 350);
  };

  // Stores the new weight too, so the next check-in measures from this one.
  const handleApplyRecalibration = (newWeight, updated) => {
    const nextForm = { ...profile.form, weightVal: String(newWeight) };
    const updatedProfile = { form: nextForm, results: updated, savedAt: Date.now() };
    setForm(nextForm);
    setProfile(updatedProfile);
    saveProfile(activeUserId, updatedProfile).then((saved) =>
      showToast(saved ? "Calorie target updated ✓" : "Couldn't save your new target. Check your connection."));
  };

  const handleApplyBodyFat = (percent, body) => {
    const nextForm = { ...profile.form, bodyFat: String(percent), body };
    // After a check-in the target comes from real weigh-ins, which beat any formula, so keep it.
    const checkedIn = profile.results.tdee !== calculateAll(profile.form).tdee;
    const nextResults = checkedIn ? profile.results : calculateAll(nextForm);
    const updated = { ...profile, form: nextForm, results: nextResults }; // savedAt is the last weigh-in
    saveProfile(activeUserId, updated).then((saved) => {
      if (!saved) { showToast("Couldn't save. Check your connection, then try again."); return; }
      setForm(nextForm);
      setProfile(updated);
      showToast(checkedIn
        ? "Saved. Your calories stay the same, as they come from your weigh-ins."
        : `Saved. Your target is now ${nextResults.targetCals.toLocaleString()} kcal ✓`);
    });
  };

  const handleTryDemo = async () => {
    const seed = buildDemoSeed();
    localStorage.setItem(`apexlifts_profile_${DEMO_USER_ID}`, JSON.stringify(seed.profile));
    localStorage.setItem(`apexlifts_plan_${DEMO_USER_ID}`, JSON.stringify(seed.plan));
    localStorage.setItem(`apexlifts_logs_${DEMO_USER_ID}`, JSON.stringify(seed.workoutLogs));
    localStorage.setItem(`apexlifts_checkins_${DEMO_USER_ID}`, JSON.stringify(seed.checkins));
    localStorage.setItem(`apexlifts_nutrition_${DEMO_USER_ID}`, JSON.stringify(seed.nutrition));

    // Also keep helper imports active for demo updates
    void savePlan; void saveWorkoutLog; void saveCheckin;

    setIsDemo(true);
    setProfile(seed.profile);
    setForm(seed.profile.form);
    setLoadedFor(DEMO_USER_ID);
    setProfileFailed(false);
    go("home");
    showToast("Live Demo loaded — 6 weeks of data ready ⚡");
  };

  const handleExitDemo = () => {
    setIsDemo(false);
    setProfile(null);
    setForm(INITIAL_FORM);
    go("home");
    showToast("Exited demo mode");
  };

  const handleConfirmReset = async () => {
    setConfirmResetOpen(false);
    localStorage.removeItem(SESSION_KEY);
    setProfile(null);
    setForm(INITIAL_FORM);
    setError("");
    go("goal");
    await deleteProfile(activeUserId);
    showToast("Plan reset — let's build your new one");
  };

  const handleEditStats = () => {
    if (profile?.form) setForm(profile.form);
    hasTyped.current = false;
    go("goal");
  };

  const handleViewPlan = () => {
    setIsNewPlan(false);
    go("plan");
  };

  const handleNavigate = (navId) => {
    if (navId === "plan" && profile) handleViewPlan();
    else go(profile ? navId : "home");
  };

  const handlePromptAuth = (reason = "") => {
    setAuthReason(reason);
    go("sign-in");
  };

  const handleContinueSaved = () => {
    setForm(savedSession.form);
    hasTyped.current = true;
    go(STEP_PAGES[savedSession.step]);
    setSavedSession(null);
  };

  const handleStartFresh = () => {
    setSavedSession(null);
    localStorage.removeItem(SESSION_KEY);
    go("goal");
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    go("home");
    setForm(INITIAL_FORM);
    setProfile(null);
    setIsDemo(false);
    setError("");
    showToast("Signed out");
  };

  const ready = !!profile && !profileLoading && !profileFailed;
  const activeNav = ["workout", "progress"].includes(page) ? page : isPlanPage(page) || page === "body-fat" ? "plan" : "home";

  if (authLoading) {
    return (
      <div className={styles.app}>
        <Header />
        <main className={styles.main}>
          <p className={styles.loadingNote}>Loading…</p>
        </main>
      </div>
    );
  }

  if (passwordRecovery) {
    return (
      <div className={styles.app}>
        <Header />
        <main className={styles.main}>
          <ResetPassword onDone={() => setPasswordRecovery(false)} />
        </main>
        <Footer />
      </div>
    );
  }

  if (page === "sign-in" && !realUserId) {
    return (
      <div className={styles.app}>
        <Header activeNav={activeNav} onNavigate={handleNavigate} hasProfile={!!profile} isDemo={isDemo} onExitDemo={handleExitDemo} />
        <main className={styles.main}>
          <Auth
            reason={authReason}
            onBack={() => { setAuthReason(""); if (from) window.history.back(); else go("home", { replace: true }); }}
          />
        </main>
        <Footer />
        <Toast message={toast} onDone={() => setToast("")} />
      </div>
    );
  }

  return (
    <div className={styles.app}>
      <Header
        activeNav={activeNav}
        onNavigate={handleNavigate}
        hasProfile={!!profile}
        isDemo={isDemo}
        isSignedIn={!!realUserId}
        onSignIn={() => handlePromptAuth("Sign in to sync your workouts & macros across devices.")}
        onSignOut={handleSignOut}
        onExitDemo={handleExitDemo}
      />
      <ProgressBar
        value={progress}
        step={step}
        stepNames={STEP_NAMES}
        onSelectStep={(n) => go(STEP_PAGES[n])}
      />

      <main className={styles.main}>
        {!step && profileLoading && <p className={styles.loadingNote}>Loading…</p>}
        {!step && !profileLoading && profileFailed && (
          <LoadError what="your plan" onRetry={() => setLoadAttempt((n) => n + 1)} />
        )}

        {page === "home" && !profileLoading && !profileFailed && (
          profile ? (
            <Dashboard
              profile={profile}
              userId={activeUserId}
              isDemo={isDemo}
              isGuest={isGuest}
              onViewPlan={handleViewPlan}
              onViewProgress={() => go("progress")}
              onLogWorkout={() => go("workout")}
              onApplyRecalibration={handleApplyRecalibration}
              onSaveAccount={() => handlePromptAuth("Create a free account to save your plan & track progress.")}
            />
          ) : (
            <Intro
              onStart={() => go("goal")}
              onTryDemo={handleTryDemo}
              savedSession={savedSession}
              onContinue={handleContinueSaved}
              onStartFresh={handleStartFresh}
            />
          )
        )}

        {page === "goal" && (
          <StepGoal
            form={form} onChange={updateForm}
            onNext={() => go("body")} onBack={() => go("home")}
          />
        )}

        {page === "body" && (
          <StepBody
            form={form} onChange={updateForm}
            onNext={() => go("lifestyle")} onBack={() => go("goal")}
          />
        )}

        {page === "lifestyle" && (
          <StepLifestyle
            form={form} onChange={updateForm}
            onSubmit={handleCalculate} onBack={() => go("body")}
            loading={loading} error={error}
          />
        )}

        {isPlanPage(page) && ready && (
          <Results
            form={profile.form}
            results={profile.results}
            weighedAt={profile.savedAt}
            userId={activeUserId}
            isGuest={isGuest}
            isDemo={isDemo}
            onSaveAccount={() => handlePromptAuth("Create a free account to save your plan & track progress.")}
            onRestart={() => setConfirmResetOpen(true)}
            onApplyRecalibration={handleApplyRecalibration}
            onEstimateBodyFat={() => go("body-fat")}
            onEditStats={handleEditStats}
            page={page}
            onChangePage={(tab) => go(tab, { replace: true })}
            isNew={isNewPlan}
          />
        )}

        {page === "body-fat" && ready && (
          <BodyFatPage
            form={profile.form}
            onUse={handleApplyBodyFat}
            onBack={() => go("plan-tools")}
          />
        )}

        {page === "workout" && ready && (
          <WorkoutLog
            profile={profile}
            userId={activeUserId}
            onBack={() => go("home")}
            onBuildPlan={handleViewPlan}
          />
        )}

        {page === "progress" && ready && (
          <Progress
            profile={profile}
            userId={activeUserId}
            onLogWorkout={() => go("workout")}
            onCheckIn={() => go("plan-tools")}
          />
        )}
      </main>

      <Footer />

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset your current plan?"
        message="This clears your stats, goal and calorie targets so you can start again. Your logged workouts stay saved."
        confirmLabel="Reset Plan"
        cancelLabel="Keep Plan"
        destructive
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}
