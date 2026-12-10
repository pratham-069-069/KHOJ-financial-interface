import { CircleAlert, LifeBuoy, RotateCcw, Search, ShieldAlert, ShieldQuestion, Volume2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { checkMessage, type ScamReason, type ScamResult } from "../api/scam";
import { ActionButton } from "../components/ActionButton";
import { BackLink } from "../components/BackLink";
import { useSpeak } from "../voice/useSpeak";

/** Common situations seniors can tap instead of typing. Each maps to one sign. */
const QUICK_PICKS = ["arrest_threat", "asks_secret", "remote_app", "pay_to_receive", "bill_cut", "prize"] as const satisfies readonly ScamReason[];

// Answers fraud fear (CLAUDE.md §2): tap what happened, or paste the message, and get a plain answer.
// Never says "safe": the best answer is "no common signs found".
export function ScamCheck() {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<ScamResult | null>(null);

  const check = async () => {
    setBusy(true);
    setFailed(false);
    try {
      setResult(await checkMessage(text));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <ScamAnswer
        result={result}
        onAgain={() => {
          setResult(null);
          setText("");
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <BackLink />
      <h1 className="text-[1.3rem] font-bold">{t("scam.title")}</h1>

      <section className="flex flex-col gap-2">
        <h2 className="text-[1.05rem] font-semibold">{t("scam.tapWhatHappened")}</h2>
        {QUICK_PICKS.map((r) => (
          <button
            key={r}
            type="button"
            data-guide-id={`scam_check.pick_${r}`}
            onClick={() => setResult({ verdict: "scam", reasons: [r] })}
            className="flex min-h-14 items-center gap-3 rounded-2xl border-[3px] border-line bg-white px-4 py-2 text-left text-[1rem] font-medium"
          >
            <CircleAlert aria-hidden size="1.3em" className="shrink-0 text-help" />
            {t(`scam.pick.${r}`)}
          </button>
        ))}
      </section>

      <section className="flex flex-col gap-2">
        <label htmlFor="scam-text" className="text-[1.05rem] font-semibold">
          {t("scam.orPaste")}
        </label>
        <textarea
          id="scam-text"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("scam.placeholder")}
          data-guide-id="scam_check.text"
          className="rounded-2xl border-[3px] border-line bg-white p-3 text-[1rem]"
        />
        <p className="text-[0.85rem] text-ink-soft">{t("scam.privacy")}</p>
        {failed && (
          <p role="alert" className="font-semibold text-help">
            {t("common.loadError")}
          </p>
        )}
        <ActionButton
          label={busy ? t("common.loading") : t("scam.check")}
          icon={Search}
          onClick={() => void check()}
          disabled={busy || !text.trim()}
          guideId="scam_check.check"
        />
      </section>
    </div>
  );
}

const LOOK = {
  scam: { icon: ShieldAlert, box: "border-help bg-red-50 text-help" },
  careful: { icon: CircleAlert, box: "border-amber-600 bg-amber-50 text-amber-800" },
  no_signs: { icon: ShieldQuestion, box: "border-line bg-white text-ink" },
} as const;

function ScamAnswer({ result, onAgain }: { result: ScamResult; onAgain: () => void }) {
  const { t } = useTranslation();
  const { say } = useSpeak();
  const navigate = useNavigate();
  const { icon: Icon, box } = LOOK[result.verdict];
  const heading = t(`scam.verdict.${result.verdict}`);
  const reasons = result.reasons.map((r) => t(`scam.reason.${r}`));
  const steps = result.verdict === "no_signs" ? [t("scam.noSignsNote")] : [t("scam.do1"), t("scam.do2"), t("scam.do3"), t("scam.do4")];

  return (
    <div className="flex flex-col gap-4">
      <BackLink onBack={onAgain} />
      <div role="status" className={`flex flex-col items-center gap-2 rounded-2xl border-[3px] p-4 text-center ${box}`}>
        <Icon aria-hidden size="3em" />
        <p className="text-[1.4rem] font-bold" data-guide-id="scam_check.verdict">
          {heading}
        </p>
      </div>

      {reasons.length > 0 && (
        <section>
          <h2 className="mb-1 text-[1.05rem] font-semibold">{t("scam.why")}</h2>
          <ul className="flex flex-col gap-2">
            {reasons.map((r) => (
              <li key={r} className="rounded-2xl border-2 border-line bg-white p-3">
                {r}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-1 text-[1.05rem] font-semibold">{t("scam.whatToDo")}</h2>
        <ol className="flex list-decimal flex-col gap-1 pl-6">
          {steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <ActionButton
        label={t("common.readAloud")}
        icon={Volume2}
        variant="secondary"
        onClick={() => void say([heading, ...reasons, ...steps].join(" "))}
        guideId="scam_check.read_aloud"
      />
      {result.verdict !== "no_signs" && (
        <ActionButton label={t("scam.alreadyPaid")} icon={LifeBuoy} onClick={() => navigate("/help")} guideId="scam_check.help" />
      )}
      <ActionButton label={t("scam.checkAnother")} icon={RotateCcw} variant="secondary" onClick={onAgain} guideId="scam_check.again" />
    </div>
  );
}
