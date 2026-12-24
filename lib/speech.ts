let pendingTimer: number | null = null;

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

function pickPreferredVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => v.lang.toLowerCase() === "en-in") ||
    voices.find((v) => v.lang.toLowerCase().startsWith("en-in")) ||
    voices.find((v) => v.lang.toLowerCase() === "en-us") ||
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ||
    voices[0]
  );
}

export function warmUpSpeech(): void {
  if (!isSpeechSupported()) return;
  try {
    // Trigger voice list load on browsers that defer getVoices()
    window.speechSynthesis.getVoices();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // Ignore browser speech errors
  }
}

export function stopSpeech(): void {
  if (pendingTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech errors
  }
}

export function speakBrief(
  text: string,
  muted: boolean,
  onStateChange?: (speaking: boolean) => void
): boolean {
  if (muted || !isSpeechSupported() || !text.trim()) {
    onStateChange?.(false);
    return false;
  }

  try {
    stopSpeech();
    window.speechSynthesis.resume();

    // Small delay after cancel() prevents Chrome from silently dropping the utterance
    pendingTimer = window.setTimeout(() => {
      pendingTimer = null;
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        const preferred = pickPreferredVoice();
        if (preferred) {
          utterance.voice = preferred;
          utterance.lang = preferred.lang;
        } else {
          utterance.lang = "en-IN";
        }
        utterance.rate = 1.02;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        utterance.onstart = () => onStateChange?.(true);
        utterance.onend = () => onStateChange?.(false);
        utterance.onerror = () => onStateChange?.(false);

        window.speechSynthesis.speak(utterance);
      } catch {
        onStateChange?.(false);
      }
    }, 60);

    return true;
  } catch {
    onStateChange?.(false);
    return false;
  }
}
