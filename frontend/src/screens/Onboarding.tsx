import { ArrowLeft, Check, GraduationCap, House, Volume2, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { ActionButton } from "../components/ActionButton";
import i18n from "../i18n";
import { LANGUAGES } from "../i18n/languages";
import { usePrefs } from "../modes/PrefsContext";
import type { ModeId } from "../modes/modes";
import { useSpeak } from "../voice/useSpeak";

type Question = "read" | "whatsapp" | "voice";
type Step = "language" | Question | "done";

const QUESTIONS: Question[] = ["read", "whatsapp", "voice"];

const QUESTION_KEY = {
  read: "onboarding.readQuestion",
  whatsapp: "onboarding.whatsappQuestion",
  voice: "onboarding.voiceQuestion",
} as const;

/**
 * First-run setup. The screen style is picked from simple answers, not from age:
 * Standard only if the person reads small text easily AND already uses WhatsApp;
 * otherwise Simple. Everything can be changed later in Settings.
 */
export function Onboarding() {
  const { t } = useTranslation();
  const prefs = usePrefs();
  const navigate = useNavigate();
  const { say } = useSpeak();
  const [step, setStep] = useState<Step>("language");
  const [answers, setAnswers] = useState<Partial<Record<Question, boolean>>>({});

  const answer = (q: Question, yes: boolean) => {
    const next = { ...answers, [q]: yes };
    setAnswers(next);
    const i = QUESTIONS.indexOf(q);
    if (i < QUESTIONS.length - 1) {
      setStep(QUESTIONS[i + 1]);
      return;
    }
    const mode: ModeId = next.read && next.whatsapp ? "standard" : "simple";
    prefs.update({ mode, voiceOn: next.voice === true });
    setStep("done");
  };

  const finish = (practiceFirst: boolean) => {
    prefs.update({ onboarded: true, practice: practiceFirst });
    navigate(practiceFirst ? "/practice" : "/", { replace: true });
  };

  const goBack = () => {
    const i = QUESTIONS.indexOf(step as Question);
    setStep(i <= 0 ? "language" : QUESTIONS[i - 1]);
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col">
      <header className="flex min-h-[56px] items-center bg-brand px-4 text-white">
        <span className="text-[1.1rem] font-bold">{t("app.name")}</span>
      </header>

      <main className="flex flex-1 flex-col gap-4 px-4 py-4">
        {step === "language" && (
          <>
            {/* The heading is shown in every language, since we don't know theirs yet. */}
            <h1 className="flex flex-col text-[1.2rem] font-bold leading-snug">
              {LANGUAGES.map((l) => (
                <span key={l.code} lang={l.code}>
                  {i18n.getFixedT(l.code)("onboarding.chooseLanguage")}
                </span>
              ))}
            </h1>
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                lang={l.code}
                data-guide-id={`onboarding.language_${l.code}`}
                onClick={() => {
                  prefs.setLanguage(l.code);
                  setStep("read");
                }}
                className="min-h-[4.5rem] rounded-2xl border-[3px] border-brand bg-white px-4 text-[1.5rem] font-bold text-brand active:scale-[0.98] transition-transform"
              >
                {l.label}
              </button>
            ))}
          </>
        )}

        {(step === "read" || step === "whatsapp" || step === "voice") && (
          <>
            <button
              type="button"
              onClick={goBack}
              className="flex min-h-[56px] items-center gap-2 self-start rounded-xl pr-4 text-[1rem] font-semibold text-brand"
            >
              <ArrowLeft aria-hidden size="1.4em" />
              {t("common.back")}
            </button>
            <p className="text-[0.9rem] font-semibold text-ink-soft">
              {t("onboarding.stepOf", { step: QUESTIONS.indexOf(step) + 1, total: QUESTIONS.length })}
            </p>
            <h1 className="text-[1.35rem] font-bold leading-snug">{t(QUESTION_KEY[step])}</h1>
            {step === "read" && (
              // Fixed small size on purpose: this is the test.
              <p className="rounded-xl border-2 border-line bg-white p-3" style={{ fontSize: "15px" }}>
                {t("onboarding.readSample")}
              </p>
            )}
            <button
              type="button"
              onClick={() => void say(t(QUESTION_KEY[step]))}
              className="flex min-h-[56px] items-center gap-2 self-start rounded-xl border-2 border-brand px-4 text-[0.95rem] font-semibold text-brand"
            >
              <Volume2 aria-hidden size="1.3em" />
              {t("onboarding.readAloud")}
            </button>
            <div className="mt-2 flex flex-col gap-3">
              <ActionButton label={t("onboarding.yes")} icon={Check} variant="secondary" onClick={() => answer(step, true)} guideId="onboarding.yes" />
              <ActionButton label={t("onboarding.no")} icon={X} variant="secondary" onClick={() => answer(step, false)} guideId="onboarding.no" />
            </div>
          </>
        )}

        {step === "done" && (
          <>
            <h1 className="text-[1.5rem] font-bold">{t("onboarding.doneTitle")}</h1>
            <p className="text-[1.1rem]">{prefs.mode === "simple" ? t("onboarding.doneSimple") : t("onboarding.doneStandard")}</p>
            <p className="text-ink-soft">{t("onboarding.changeLater")}</p>
            <div className="mt-2 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <span className="self-start rounded-lg bg-send px-2 py-0.5 text-[0.8rem] font-bold text-white">
                  {t("onboarding.recommended")}
                </span>
                <ActionButton label={t("onboarding.practiceFirst")} icon={GraduationCap} onClick={() => finish(true)} guideId="onboarding.practice_first" />
              </div>
              <ActionButton label={t("onboarding.start")} icon={House} variant="secondary" onClick={() => finish(false)} guideId="onboarding.start" />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
