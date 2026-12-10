import { BookOpen, Volume2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { bankApi } from "../api/bank";
import { BackLink } from "../components/BackLink";
import { BigButton } from "../components/BigButton";
import { LoadState } from "../components/LoadState";
import { formatRupees, formatTime } from "../lib/format";
import { useAsync } from "../lib/useAsync";
import { usePrefs } from "../modes/PrefsContext";
import { useSpeak } from "../voice/useSpeak";
import { ActionButton } from "../components/ActionButton";

/**
 * Balance as one large number. It is never spoken automatically (others may be listening);
 * the user can press Read aloud.
 */
export function Balance() {
  const { t } = useTranslation();
  const { language, practice } = usePrefs();
  const account = useAsync(() => bankApi.account(practice), [practice]);
  const [checkedAt] = useState(() => new Date());
  const { say } = useSpeak();

  return (
    <div>
      <BackLink />
      <LoadState states={[account]}>
        {() => (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col items-center gap-2 rounded-2xl border-[3px] border-balance bg-white px-4 py-6 text-center">
              <h1 className="text-[1.15rem] font-bold">{t("balance.title")}</h1>
              <p className="text-[2.6rem] font-bold leading-tight text-balance" data-guide-id="balance.amount">
                {formatRupees(account.data!.balance, language)}
              </p>
              <p className="text-ink-soft">{t("balance.account", { number: account.data!.maskedNumber })}</p>
              <p className="text-[0.85rem] text-ink-soft">{t("balance.asOf", { time: formatTime(checkedAt, language) })}</p>
            </div>
            <ActionButton
              label={t("balance.readAloud")}
              icon={Volume2}
              variant="secondary"
              onClick={() => void say(t("balance.spoken", { amount: formatRupees(account.data!.balance, language) }))}
              guideId="balance.read_aloud"
            />
            <BigButton to="/history" label={t("history.title")} icon={BookOpen} guideId="balance.history" />
          </div>
        )}
      </LoadState>
    </div>
  );
}
