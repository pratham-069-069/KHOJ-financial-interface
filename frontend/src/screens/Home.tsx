import { Bell, BookOpen, ChevronRight, GraduationCap, HeartHandshake, ReceiptText, Send, ShieldAlert, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { bankApi } from "../api/bank";
import { Avatar } from "../components/Avatar";
import { BigButton } from "../components/BigButton";
import { useNotices } from "../lib/notices";
import { useAsync } from "../lib/useAsync";
import { usePrefs } from "../modes/PrefsContext";

// Home: only four big actions. Above them, who is using the app (tap for "My account")
// and, when there are any, a line about new messages. Standard mode adds a short "More" row.
export function Home() {
  const { t } = useTranslation();
  const { settings, practice, language } = usePrefs();
  const account = useAsync(() => bankApi.account(practice), [practice]);
  const { unread } = useNotices();
  const shape = settings.homeLayout === "list" ? "row" : "tile";
  const fullName = account.data ? (account.data.holderName[language] ?? account.data.holderName["en-IN"]) : "";
  const firstName = fullName.split(" ")[0];

  return (
    <div>
      <Link to="/profile" data-guide-id="home.profile" className="mb-3 flex min-h-[56px] items-center gap-3">
        <Avatar name={fullName || "?"} color="#0f3d2e" photo={account.data?.photo} size="3.2rem" />
        <span className="flex flex-1 flex-col">
          <span className="text-[1.2rem] font-bold leading-tight">{firstName ? t("home.hello", { name: firstName }) : t("home.helloNoName")}</span>
          <span className="text-[0.95rem] text-ink-soft">{t("home.question")}</span>
        </span>
        <ChevronRight aria-hidden className="text-ink-soft" />
      </Link>

      {unread > 0 && (
        <Link
          to="/notifications"
          data-guide-id="home.notifications"
          className="mb-3 flex min-h-[56px] items-center gap-3 rounded-2xl border-[3px] border-amber-500 bg-amber-50 px-4 py-2 font-bold"
        >
          <Bell aria-hidden size="1.4em" className="shrink-0 text-amber-700" />
          <span className="flex-1">{t("notices.newCount", { count: unread })}</span>
          <ChevronRight aria-hidden />
        </Link>
      )}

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
