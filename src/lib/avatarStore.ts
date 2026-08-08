import { create } from "zustand";

export type AvatarExpression = "neutral" | "listening" | "thinking" | "concerned" | "priority";
export type AvatarDock = "corner" | "stage";

interface AvatarState {
  expression: AvatarExpression;
  isSpeaking: boolean;
  isListening: boolean;
  mouthAmplitude: number;
  subtitle: string;
  dock: AvatarDock;
  voiceEnabled: boolean;

  setExpression: (e: AvatarExpression) => void;
  setDock: (d: AvatarDock) => void;
  setListening: (v: boolean) => void;
  setMouthAmplitude: (v: number) => void;
  toggleVoice: () => void;
  speak: (text: string, expression?: AvatarExpression) => Promise<void>;
  stopSpeaking: () => void;
}

let amplitudeDecayTimer: ReturnType<typeof setInterval> | null = null;

export const useAvatarStore = create<AvatarState>((set, get) => ({
  expression: "neutral",
  isSpeaking: false,
  isListening: false,
  mouthAmplitude: 0,
  subtitle: "",
  dock: "corner",
  voiceEnabled: true,

  setExpression: (expression) => set({ expression }),
  setDock: (dock) => set({ dock }),
  setListening: (isListening) =>
    set({ isListening, expression: isListening ? "listening" : get().expression }),
  setMouthAmplitude: (mouthAmplitude) => set({ mouthAmplitude }),
  toggleVoice: () => set((s) => ({ voiceEnabled: !s.voiceEnabled })),

  stopSpeaking: () => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (amplitudeDecayTimer) clearInterval(amplitudeDecayTimer);
    set({ isSpeaking: false, mouthAmplitude: 0, subtitle: "" });
  },

  speak: (text, expression) => {
    return new Promise((resolve) => {
      const { voiceEnabled } = get();
      set({
        subtitle: text,
        isSpeaking: true,
        expression: expression ?? get().expression,
      });

      if (!voiceEnabled || typeof window === "undefined" || !window.speechSynthesis) {
        // Fallback: simulate speaking duration for lip-sync/UI purposes even
        // without audio, so the flow still feels responsive.
        const duration = Math.min(4000, Math.max(900, text.length * 40));
        let elapsed = 0;
        amplitudeDecayTimer = setInterval(() => {
          elapsed += 80;
          set({ mouthAmplitude: Math.random() * 0.6 + 0.2 });
          if (elapsed >= duration) {
            if (amplitudeDecayTimer) clearInterval(amplitudeDecayTimer);
            set({ isSpeaking: false, mouthAmplitude: 0 });
            resolve();
          }
        }, 80);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.05;
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find((v) => /female|samantha|victoria|zira/i.test(v.name));
      if (preferred) utterance.voice = preferred;

      utterance.onboundary = () => {
        set({ mouthAmplitude: 0.55 + Math.random() * 0.45 });
      };
      utterance.onend = () => {
        set({ isSpeaking: false, mouthAmplitude: 0 });
        resolve();
      };
      utterance.onerror = () => {
        set({ isSpeaking: false, mouthAmplitude: 0 });
        resolve();
      };

      // Continuous gentle decay between word boundaries for a fluid mouth.
      if (amplitudeDecayTimer) clearInterval(amplitudeDecayTimer);
      amplitudeDecayTimer = setInterval(() => {
        set((s) => ({ mouthAmplitude: s.mouthAmplitude * 0.75 }));
      }, 70);

      window.speechSynthesis.speak(utterance);
    });
  },
}));
