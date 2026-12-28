import { useState, useEffect, useCallback } from "react";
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
import StepGoal        from "./components/steps/Step3Goal";
import StepBody        from "./components/steps/Step1Body";
import StepLifestyle   from "./components/steps/Step2Lifestyle";
import Results         from "./components/results/Results";

import { calculateAll, applyCalorieLimit } from "./utils/calculations";

import "./styles/global.css";
import styles from "./App.module.css";

const SESSION_KEY = "apexlifts_session";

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

export default function App() {
  // ── Auth ──
  const [session,          setSession]          = useState(null);
  const [authLoading,      setAuthLoading]      = useState(isSupabaseConfigured);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [showAuth,         setShowAuth]         = useState(false);
  const [authReason,       setAuthReason]       = useState("");

  // ── Demo / Guest modes ──
  const [isDemo,           setIsDemo]           = useState(false);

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
        setShowAuth(false);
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
  const [step,         setStep]         = useState(0);
  const [form,         setForm]         = useState(INITIAL_FORM);
  const [results,      setResults]      = useState(null);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState("");
  const [savedSession, setSavedSession] = useState(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s?.step >= 1 && s?.step <= 3 && s?.form) return s;
      }
    } catch { /* storage unavailable */ }
    return null;
  });
  const [profile,        setProfile]        = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileFailed,  setProfileFailed]  = useState(false);
  const [loadAttempt,    setLoadAttempt]    = useState(0);
  const [planTab,        setPlanTab]        = useState(undefined);
  const [isNewPlan,      setIsNewPlan]      = useState(false); // just finished the questions

  // Load profile whenever active account/mode changes (including guest localStorage or signed-in Supabase).
  useEffect(() => {
    if (isDemo) return; // handled synchronously in handleTryDemo
    let cancelled = false;
    setProfileLoading(true);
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
      if (loaded) {
        setForm(loaded.form);
        setResults(loaded.results);
      }
      setProfileLoading(false);
    })().catch((e) => {
      console.error(e);
      if (cancelled) return;
      setProfileFailed(true);
      setProfileLoading(false);
    });
    return () => { cancelled = true; };
  }, [activeUserId, realUserId, isDemo, showToast, loadAttempt]);

  // Start each screen at the top instead of wherever the last one was scrolled.
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [step]);

  // Persist the in-progress wizard session locally
  useEffect(() => {
    if (step < 1 || step > 3) return;
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ form, step }));
    } catch { /* storage unavailable */ }
  }, [form, step]);

  const updateForm = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const progress = step === 0 ? 0 : step >= 4 ? 100 : (step / 3) * 100;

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
        setResults(calc);
        setProfile(newProfile);
        localStorage.removeItem(SESSION_KEY);
        setPlanTab(undefined);
        setIsNewPlan(true);
        setStep(4);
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
    setResults(updated);
    setProfile(updatedProfile);
    saveProfile(activeUserId, updatedProfile).then((saved) =>
      showToast(saved ? "Calorie target updated ✓" : "Couldn't save your new target. Check your connection."));
  };

  const handleApplyBodyFat = (percent, body) => {
    const nextForm = { ...profile.form, bodyFat: String(percent), body };
    // After a check-in the target comes from real weigh-ins, which beat any formula, so keep it.
    const checkedIn = results.tdee !== calculateAll(profile.form).tdee;
    const nextResults = checkedIn ? results : calculateAll(nextForm);
    const updated = { ...profile, form: nextForm, results: nextResults }; // savedAt is the last weigh-in
    saveProfile(activeUserId, updated).then((saved) => {
      if (!saved) { showToast("Couldn't save. Check your connection, then try again."); return; }
      setForm(nextForm);
      setResults(nextResults);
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
    setResults(seed.profile.results);
    setProfileLoading(false);
    setProfileFailed(false);
    setShowAuth(false);
    setStep(0);
    showToast("Live Demo loaded — 6 weeks of data ready ⚡");
  };

  const handleExitDemo = () => {
    setIsDemo(false);
    setProfile(null);
    setResults(null);
    setForm(INITIAL_FORM);
    setStep(0);
    showToast("Exited demo mode");
  };

  const handleConfirmReset = async () => {
    setConfirmResetOpen(false);
    localStorage.removeItem(SESSION_KEY);
    setResults(null);
    setProfile(null);
    setForm(INITIAL_FORM);
    setError("");
    setStep(1);
    await deleteProfile(activeUserId);
    showToast("Plan reset — let's build your new one");
  };

  const handleEditStats = () => {
    if (profile?.form) setForm(profile.form);
    setStep(1);
  };

  const handleViewPlan = (tab) => {
    if (!profile) return;
    setForm(profile.form);
    setResults(profile.results);
    setPlanTab(tab);
    setIsNewPlan(false);
    setStep(4);
  };

  const handleNavigate = (navId) => {
    setShowAuth(false);
    if (navId === "home") { setStep(0); return; }
    if (navId === "workout") { setStep(profile ? 5 : 0); return; }
    if (navId === "progress") { setStep(profile ? 6 : 0); return; }
    if (navId === "plan") {
      if (profile) handleViewPlan();
      else setStep(0);
    }
  };

  const handlePromptAuth = (reason = "") => {
    setAuthReason(reason);
    setShowAuth(true);
  };

  const handleContinueSaved = () => {
    setForm(savedSession.form);
    setStep(savedSession.step);
    setSavedSession(null);
  };

  const handleStartFresh = () => {
    setSavedSession(null);
    localStorage.removeItem(SESSION_KEY);
    setStep(1);
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setStep(0);
    setForm(INITIAL_FORM);
    setResults(null);
    setProfile(null);
    setIsDemo(false);
    setError("");
    showToast("Signed out");
  };

  const activeNav = step === 6 ? "progress" : step === 5 ? "workout" : step === 4 ? "plan" : "home";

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

  if (showAuth && !realUserId) {
    return (
      <div className={styles.app}>
        <Header activeNav={activeNav} onNavigate={handleNavigate} hasProfile={!!profile} isDemo={isDemo} onExitDemo={handleExitDemo} />
        <main className={styles.main}>
          <Auth
            reason={authReason}
            onBack={() => { setShowAuth(false); setAuthReason(""); }}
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
        onSelectStep={(n) => setStep(n)}
      />

      <main className={styles.main}>
        {step === 0 && (
          profileLoading ? (
            <p className={styles.loadingNote}>Loading your dashboard…</p>
          ) : profileFailed ? (
            <LoadError what="your plan" onRetry={() => setLoadAttempt((n) => n + 1)} />
          ) : profile ? (
            <Dashboard
              profile={profile}
              userId={activeUserId}
              isDemo={isDemo}
              isGuest={isGuest}
              onViewPlan={handleViewPlan}
              onViewProgress={() => setStep(6)}
              onLogWorkout={() => setStep(5)}
              onSaveAccount={() => handlePromptAuth("Create a free account to save your plan & track progress.")}
            />
          ) : (
            <Intro
              onStart={() => setStep(1)}
              onTryDemo={handleTryDemo}
              savedSession={savedSession}
              onContinue={handleContinueSaved}
              onStartFresh={handleStartFresh}
            />
          )
        )}

        {step === 1 && (
          <StepGoal
            form={form} onChange={updateForm}
            onNext={() => setStep(2)} onBack={() => setStep(0)}
          />
        )}

        {step === 2 && (
          <StepBody
            form={form} onChange={updateForm}
            onNext={() => setStep(3)} onBack={() => setStep(1)}
          />
        )}

        {step === 3 && (
          <StepLifestyle
            form={form} onChange={updateForm}
            onSubmit={handleCalculate} onBack={() => setStep(2)}
            loading={loading} error={error}
          />
        )}

        {step === 4 && results && profile && (
          <Results
            key={`${planTab}-${isNewPlan}`}
            form={form}
            results={results}
            weighedAt={profile.savedAt}
            userId={activeUserId}
            isGuest={isGuest}
            isDemo={isDemo}
            onSaveAccount={() => handlePromptAuth("Create a free account to save your plan & track progress.")}
            onRestart={() => setConfirmResetOpen(true)}
            onApplyRecalibration={handleApplyRecalibration}
            onApplyBodyFat={handleApplyBodyFat}
            onEditStats={handleEditStats}
            initialTab={planTab}
            isNew={isNewPlan}
          />
        )}

        {step === 5 && profile && (
          <WorkoutLog
            profile={profile}
            userId={activeUserId}
            onBack={() => setStep(0)}
            onBuildPlan={() => handleViewPlan("Training")}
          />
        )}

        {step === 6 && profile && (
          <Progress
            profile={profile}
            userId={activeUserId}
            onLogWorkout={() => setStep(5)}
            onCheckIn={() => handleViewPlan("Tools")}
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
