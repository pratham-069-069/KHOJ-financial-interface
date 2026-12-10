import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import i18n from "../i18n";
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from "../i18n/languages";
import { DEFAULT_MODE, MODES, TEXT_SIZES, type ModeId, type ModeSettings, type TextSize } from "./modes";

export type VoiceSpeed = "slow" | "normal";

// Only harmless display preferences are kept on the device. Never PINs, OTPs or account data.
export interface Prefs {
  /** False until the first-run questions are answered. */
  onboarded: boolean;
  language: LanguageCode;
  mode: ModeId;
  textSize: TextSize;
  practice: boolean;
  voiceOn: boolean;
  voiceSpeed: VoiceSpeed;
  /** Trusted family helper (a family contact id) told about large payments. Mock only. */
  helperId: string | null;
}

interface PrefsValue extends Prefs {
  settings: ModeSettings;
  update: (changes: Partial<Prefs>) => void;
  setLanguage: (l: LanguageCode) => void;
  setMode: (m: ModeId) => void;
  setPractice: (p: boolean) => void;
}

const STORAGE_KEY = "khoj240.prefs";

export const DEFAULT_PREFS: Prefs = {
  onboarded: false,
  language: DEFAULT_LANGUAGE,
  mode: DEFAULT_MODE,
  textSize: "normal",
  practice: false,
  voiceOn: true,
  voiceSpeed: "slow",
  helperId: null,
};

const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;

export function loadPrefs(): Prefs {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<Record<keyof Prefs, unknown>>;
    return {
      onboarded: raw.onboarded === true,
      language: isLanguageCode(raw.language) ? raw.language : DEFAULT_PREFS.language,
      mode: oneOf(raw.mode, ["simple", "standard"] as const, DEFAULT_PREFS.mode),
      textSize: oneOf(raw.textSize, Object.keys(TEXT_SIZES) as TextSize[], DEFAULT_PREFS.textSize),
      practice: raw.practice === true,
      voiceOn: typeof raw.voiceOn === "boolean" ? raw.voiceOn : DEFAULT_PREFS.voiceOn,
      voiceSpeed: oneOf(raw.voiceSpeed, ["slow", "normal"] as const, DEFAULT_PREFS.voiceSpeed),
      helperId: typeof raw.helperId === "string" && /^[a-z0-9_-]{1,40}$/.test(raw.helperId) ? raw.helperId : null,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

const PrefsContext = createContext<PrefsValue | null>(null);

export function PrefsProvider({ initial, children }: { initial: Prefs; children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(initial);
  const settings = MODES[prefs.mode];
  const rootFontPx = Math.round(settings.rootFontPx * TEXT_SIZES[prefs.textSize]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Storage blocked (private window): app still works, prefs just reset next visit.
    }
  }, [prefs]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = `${rootFontPx}px`;
    root.dataset.mode = prefs.mode;
    root.lang = prefs.language;
    void i18n.changeLanguage(prefs.language);
  }, [prefs.mode, prefs.language, rootFontPx]);

  const value = useMemo<PrefsValue>(() => {
    const update = (changes: Partial<Prefs>) => setPrefs((p) => ({ ...p, ...changes }));
    return {
      ...prefs,
      settings,
      update,
      setLanguage: (language) => update({ language }),
      setMode: (mode) => update({ mode }),
      setPractice: (practice) => update({ practice }),
    };
  }, [prefs, settings]);

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs() {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error("usePrefs must be used inside PrefsProvider");
  return ctx;
}
