import { Bell, Settings as SettingsIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { bankApi } from "../api/bank";
import { ActionButton } from "../components/ActionButton";
import { Avatar } from "../components/Avatar";
import { BackLink } from "../components/BackLink";
import { LoadState } from "../components/LoadState";
import { contactName } from "../lib/contacts";
import { useAsync } from "../lib/useAsync";
import { usePrefs } from "../modes/PrefsContext";

// "My account": who this (demo) account belongs to, which bank, and the trusted helper.
// The full account number is never shown, only the last four digits.
export function Profile() {
  const { t } = useTranslation();
  const { practice, language, helperId } = usePrefs();
  const navigate = useNavigate();
  const account = useAsync(() => bankApi.account(practice), [practice]);
  const contacts = useAsync(() => bankApi.contacts(false), []);

  return (
    <div>
      <BackLink />
      <LoadState states={[account, contacts]}>
        {() => {
          const a = account.data!;
          const name = a.holderName[language] ?? a.holderName["en-IN"];
          const helper = contacts.data!.find((c) => c.id === helperId && c.isFamily);
          const rows: [string, string][] = [
            [t("profile.bank"), a.bankName[language] ?? a.bankName["en-IN"]],
            [t("profile.number"), a.maskedNumber],
            [t("helper.title"), helper ? `${contactName(helper, language)} (${t(`relation.${helper.relation}`)})` : t("helper.none")],
          ];
          return (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col items-center gap-2 text-center">
                <Avatar name={name} color="#0f3d2e" photo={a.photo} size="7rem" />
                <h1 className="text-[1.4rem] font-bold" data-guide-id="profile.name">
                  {name}
                </h1>
                {practice && <p className="rounded-lg bg-practice px-3 font-semibold">{t("profile.practiceAccount")}</p>}
              </div>

              <dl className="divide-y-2 divide-line rounded-2xl border-2 border-line bg-white">
                {rows.map(([k, v]) => (
                  <div key={k} className="flex flex-col px-4 py-2">
                    <dt className="text-[0.85rem] text-ink-soft">{k}</dt>
                    <dd className="text-[1.1rem] font-bold [overflow-wrap:anywhere]">{v}</dd>
                  </div>
                ))}
              </dl>

              <p className="rounded-2xl border-2 border-brand bg-white p-3 text-[0.9rem]">{t("profile.demoNote")}</p>

              <ActionButton label={t("notices.title")} icon={Bell} variant="secondary" onClick={() => navigate("/notifications")} guideId="profile.notifications" />
              <ActionButton label={t("common.settings")} icon={SettingsIcon} variant="secondary" onClick={() => navigate("/settings")} guideId="profile.settings" />
            </div>
          );
        }}
      </LoadState>
    </div>
  );
}
