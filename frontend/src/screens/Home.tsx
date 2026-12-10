import { BookOpen, GraduationCap, HeartHandshake, ReceiptText, Send, ShieldAlert, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BigButton } from "../components/BigButton";
import { usePrefs } from "../modes/PrefsContext";

// Home: only four big actions. Standard mode adds a short "More" row.
export function Home() {
  const { t } = useTranslation();
  const { settings, practice } = usePrefs();
  const shape = settings.homeLayout === "list" ? "row" : "tile";

  return (
    <div>
      <h1 className="mb-4 text-[1.25rem] font-bold">{t("home.greeting")}</h1>

      <div className={settings.homeLayout === "list" ? "flex flex-col gap-3" : "grid grid-cols-2 gap-3"}>
        <BigButton to="/send" label={t("home.sendMoney")} icon={Send} tone="send" shape={shape} guideId="home.send_money" />
        <BigButton to="/bill" label={t("home.payBill")} icon={ReceiptText} tone="bill" shape={shape} guideId="home.pay_bill" />
        <BigButton to="/balance" label={t("home.checkBalance")} icon={Wallet} tone="balance" shape={shape} guideId="home.check_balance" />
        <BigButton to="/family" label={t("home.sendFamily")} icon={HeartHandshake} tone="family" shape={shape} guideId="home.send_family" />
      </div>

      {/* While practising, the way to practice tasks and "Stop practice" is always on Home. */}
      {practice && (
        <div className="mt-4">
          <BigButton to="/practice" label={t("practice.homeLink")} icon={GraduationCap} guideId="home.practice_tasks" />
        </div>
      )}

      {settings.showSecondaryActions && (
        <section className="mt-6">
          <h2 className="mb-2 text-[1rem] font-semibold text-ink-soft">{t("home.more")}</h2>
          <div className="flex flex-col gap-2">
            <BigButton to="/history" label={t("home.history")} icon={BookOpen} guideId="home.history" />
            {!practice && <BigButton to="/practice" label={t("home.practice")} icon={GraduationCap} guideId="home.practice" />}
            <BigButton to="/scam-check" label={t("home.scamCheck")} icon={ShieldAlert} guideId="home.scam_check" />
          </div>
        </section>
      )}
    </div>
  );
}
