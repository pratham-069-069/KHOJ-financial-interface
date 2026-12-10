import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import hi from "./locales/hi.json";
import gu from "./locales/gu.json";
import { DEFAULT_LANGUAGE, type LanguageCode } from "./languages";

// Compile-time check: every locale must have every key that en.json has.
const hiChecked: typeof en = hi;
const guChecked: typeof en = gu;

export const resources = {
  "en-IN": { translation: en },
  "hi-IN": { translation: hiChecked },
  "gu-IN": { translation: guChecked },
} satisfies Record<LanguageCode, { translation: typeof en }>;

export function initI18n(lng: LanguageCode) {
  return i18n.use(initReactI18next).init({
    resources,
    lng,
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: { escapeValue: false }, // React already escapes
    returnNull: false,
  });
}

export default i18n;
