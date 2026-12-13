import { CircleCheckBig, CircleX, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { bankApi } from "../api/bank";
import { ActionButton } from "../components/ActionButton";
import { clearSeenNotices } from "../lib/notices";
import { useAsync } from "../lib/useAsync";
import { DEFAULT_PREFS, usePrefs } from "../modes/PrefsContext";
import { useCaption } from "../voice/CaptionContext";

interface Status {
  server: boolean;
  speech: boolean;
  brain: string;
}

async function loadStatus(): Promise<Status> {
  try {
    const res = await fetch("/api/voice/status");
    const data = (await res.json()) as { speech?: boolean; brain?: string };
    return { server: res.ok, speech: data.speech === true, brain: data.brain ?? "?" };
  } catch {
    return { server: false, speech: false, brain: "?" };
  }
}

// Hidden page for the research team on testing day (open /tester; not linked anywhere).
// Resets the phone and the mock bank so every participant starts from the same place.
export function Tester() {
  const { t } = useTranslation();
  const { update, language } = usePrefs();
  const { clearCaption } = useCaption();
  const navigate = useNavigate();
  const status = useAsync(loadStatus, []);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  const reset = async () => {
    setState("busy");
    try {
      await bankApi.resetDemo();
      clearCaption();
      clearSeenNotices();
      // Keep the language the team is testing in; onboarding asks again anyway.
      update({ ...DEFAULT_PREFS, language });
      navigate("/");
    } catch {
      setState("failed");
    }
  };

  const rows: [string, boolean, string?][] = status.data
    ? [
        [t("tester.server"), status.data.server],
        [t("tester.speech"), status.data.speech],
        [t("tester.brain"), true, status.data.brain === "llm" ? t("tester.brainLlm") : t("tester.brainRules")],
      ]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[1.3rem] font-bold">{t("tester.title")}</h1>
      <p>{t("tester.intro")}</p>

      <dl className="divide-y-2 divide-line rounded-2xl border-2 border-line bg-white" data-guide-id="tester.status">
        {rows.map(([label, ok, extra]) => (
          <div key={label} className="flex items-center gap-2 px-3 py-2">
            {ok ? <CircleCheckBig aria-hidden className="text-send" /> : <CircleX aria-hidden className="text-help" />}
            <dt className="flex-1">{label}</dt>
            <dd className="font-bold">{extra ?? (ok ? t("tester.ready") : t("tester.notReady"))}</dd>
          </div>
        ))}
      </dl>

      {state === "failed" && (
        <p role="alert" className="font-semibold text-help">
          {t("common.loadError")}
        </p>
      )}
      <ActionButton
        label={t("tester.reset")}
        icon={RotateCcw}
        onClick={() => void reset()}
        disabled={state === "busy"}
        guideId="tester.reset"
      />
      <p className="text-[0.85rem] text-ink-soft">{t("tester.resetNote")}</p>
    </div>
  );
}
