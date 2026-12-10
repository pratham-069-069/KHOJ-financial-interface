import { BookOpen, CircleCheckBig, MessageCircle, ShieldAlert, Volume2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { bankApi } from "../api/bank";
import { ActionButton } from "../components/ActionButton";
import { BackLink } from "../components/BackLink";
import { contactName } from "../lib/contacts";
import { useAsync } from "../lib/useAsync";
import { usePrefs } from "../modes/PrefsContext";
import { useSpeak } from "../voice/useSpeak";

// "Don't know where to complain" (CLAUDE.md §2): one clear list of what to do, in order.
// Phone numbers are shown large but are not tap-to-call links, so nobody calls the real
// helpline by accident while testing the prototype.
export function Help() {
  const { t } = useTranslation();
  const { say } = useSpeak();
  const navigate = useNavigate();

  const steps = [
    { title: t("help.step1Title"), body: t("help.step1Body") },
    { title: t("help.step2Title"), body: t("help.step2Body") },
    { title: t("help.step3Title"), body: t("help.step3Body"), big: "1930" },
    { title: t("help.step4Title"), body: t("help.step4Body"), big: "cybercrime.gov.in" },
    { title: t("help.step5Title"), body: t("help.step5Body"), big: "cms.rbi.org.in" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <BackLink />
      <h1 className="text-[1.3rem] font-bold">{t("help.title")}</h1>
      <p>{t("help.intro")}</p>

      <ol className="flex flex-col gap-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3 rounded-2xl border-2 border-line bg-white p-3" data-guide-id={`help.step_${i + 1}`}>
            <span aria-hidden className="flex h-[2.2rem] w-[2.2rem] shrink-0 items-center justify-center rounded-full bg-help text-[1.1rem] font-bold text-white">
              {i + 1}
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="text-[1.1rem] font-bold">{s.title}</h2>
              <p>{s.body}</p>
              {s.big && <p className="text-[1.5rem] font-bold tracking-wide text-help [overflow-wrap:anywhere]">{s.big}</p>}
            </div>
          </li>
        ))}
      </ol>

      <ActionButton
        label={t("common.readAloud")}
        icon={Volume2}
        variant="secondary"
        onClick={() => void say([t("help.intro"), ...steps.map((s, i) => `${i + 1}. ${s.title}. ${s.body}`)].join(" "))}
        guideId="help.read_aloud"
      />

      <HelperCard />

      <section className="flex flex-col gap-2">
        <h2 className="text-[1.05rem] font-semibold">{t("help.wrongPersonTitle")}</h2>
        <p>{t("help.wrongPersonBody")}</p>
        <ActionButton label={t("help.openPassbook")} icon={BookOpen} variant="secondary" onClick={() => navigate("/history")} guideId="help.passbook" />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-[1.05rem] font-semibold">{t("help.strangeCallTitle")}</h2>
        <ActionButton label={t("home.scamCheck")} icon={ShieldAlert} variant="secondary" onClick={() => navigate("/scam-check")} guideId="help.scam_check" />
      </section>
    </div>
  );
}

/** Ask the trusted family helper to call (mock message). Only shown when one is chosen in Settings. */
function HelperCard() {
  const { t } = useTranslation();
  const { helperId, language } = usePrefs();
  const contacts = useAsync(() => bankApi.contacts(false), []);
  const [state, setState] = useState<"idle" | "busy" | "sent" | "failed">("idle");
  const helper = contacts.data?.find((c) => c.id === helperId && c.isFamily);
  if (!helper) return null;
  const name = contactName(helper, language);

  const ask = async () => {
    setState("busy");
    try {
      await bankApi.notifyHelper(helper.id, "help_request");
      setState("sent");
    } catch {
      setState("failed");
    }
  };

  return (
    <section className="flex flex-col gap-2 rounded-2xl border-2 border-family bg-white p-3">
      <h2 className="text-[1.05rem] font-semibold">{t("help.helperTitle")}</h2>
      {state === "sent" ? (
        <p role="status" className="flex items-start gap-2 font-semibold text-send">
          <CircleCheckBig aria-hidden size="1.3em" className="mt-0.5 shrink-0" />
          {t("help.helperSent", { name })}
        </p>
      ) : (
        <>
          <ActionButton
            label={t("help.askHelper", { name })}
            icon={MessageCircle}
            onClick={() => void ask()}
            disabled={state === "busy"}
            guideId="help.ask_helper"
          />
          {state === "failed" && (
            <p role="alert" className="font-semibold text-help">
              {t("common.loadError")}
            </p>
          )}
        </>
      )}
      <p className="text-[0.85rem] text-ink-soft">{t("helper.demoNote")}</p>
    </section>
  );
}
