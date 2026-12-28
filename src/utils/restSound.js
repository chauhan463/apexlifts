const KEY = "apexlifts_rest_sound";
let ctx = null;

export function isSoundOn() {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}

export function setSoundOn(on) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* storage unavailable */ }
}

// Phones only allow sound that was unlocked by a tap, so call this from one.
export function unlockSound() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume?.().catch(() => {});
  } catch { /* no audio support */ }
}

// Two short beeps, plus a buzz on phones that support it.
export function playRestOver() {
  navigator.vibrate?.([200, 100, 200]);
  if (!ctx || !isSoundOn()) return;
  [0, 0.25].forEach((delay) => {
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.2);
  });
}
