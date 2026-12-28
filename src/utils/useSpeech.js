import { useCallback, useEffect, useRef, useState } from "react";

const Recognition = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

const ERRORS = {
  "not-allowed": "The microphone is blocked. Allow it in your browser's site settings, or type instead.",
  "service-not-allowed": "Voice input isn't allowed here. You can type instead.",
  "audio-capture": "No microphone found. You can type instead.",
  "no-speech": "Didn't hear anything. Try again.",
  network: "Voice input needs a connection. You can type instead.",
};

// Voice input through the browser's Web Speech API.
//   status:  "idle" | "listening" | "unsupported"
//   interim: words heard so far, which may still change
// `onText` gets the final words.
export function useSpeech(onText) {
  const [status, setStatus]   = useState(Recognition ? "idle" : "unsupported");
  const [interim, setInterim] = useState("");
  const [error, setError]     = useState("");
  const active = useRef(null);
  const latest = useRef(onText);
  latest.current = onText;

  useEffect(() => () => { active.current?.abort(); active.current = null; }, []);

  const start = useCallback(() => {
    if (!Recognition || active.current) return;
    const recognition = new Recognition();
    // Indian English copes best with "roti" and "paneer". Other languages keep the browser's own.
    recognition.lang = /^en/i.test(navigator.language) ? "en-IN" : navigator.language;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let done = "";
      let pending = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) done += result[0].transcript; else pending += result[0].transcript;
      }
      setInterim(pending);
      if (done.trim()) latest.current(done.trim());
    };
    recognition.onerror = (event) => {
      if (event.error !== "aborted") setError(ERRORS[event.error] ?? "Voice input stopped. Try again, or type instead.");
    };
    recognition.onend = () => {
      if (active.current !== recognition) return;
      active.current = null;
      setInterim("");
      setStatus("idle");
    };
    setError("");
    try {
      recognition.start();
      active.current = recognition;
      setStatus("listening");
    } catch {
      setError("Voice input couldn't start. You can type instead.");
    }
  }, []);

  const stop = useCallback(() => active.current?.stop(), []);

  return { status, interim, error, start, stop };
}
