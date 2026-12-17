"use client";

let currentAudio: HTMLAudioElement | null = null;

function getAudioUrl(relativePath: string): string {
  const base = process.env.NEXT_PUBLIC_AUDIO_BASE_URL?.replace(/\/+$/, "");
  if (base) {
    return `${base}/${relativePath}`;
  }
  return `/audio/${relativePath}`;
}

function speakFallback(text: string, accent: "us" | "uk" = "us", rate = 1.0) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = accent === "uk" ? "en-GB" : "en-US";
  utter.rate = rate;
  window.speechSynthesis.speak(utter);
}

export function stopVocabAudio(): void {
  if (typeof window === "undefined") return;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Play pre-generated Azure Neural MP3 (instant <50ms).
 * Only falls back to Web Speech API if the MP3 fails to load (never on AbortError / autoplay block).
 */
export function playVocabAudio(
  relativePath: string,
  fallbackText: string,
  accent: "us" | "uk" = "us",
  playbackRate = 1.0
): void {
  if (typeof window === "undefined") return;

  stopVocabAudio();

  const url = getAudioUrl(relativePath);
  const audio = new Audio(url);
  audio.playbackRate = playbackRate;
  currentAudio = audio;

  audio.onerror = () => {
    if (currentAudio === audio) {
      speakFallback(fallbackText, accent, playbackRate);
    }
  };

  audio.play().catch((err: unknown) => {
    const name = err instanceof Error ? err.name : "";
    // Ignore browser autoplay policy blocks or user interrupting with another click
    if (name === "AbortError" || name === "NotAllowedError") {
      return;
    }
  });
}
