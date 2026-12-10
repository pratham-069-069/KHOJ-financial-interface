import { CircleHelp, House, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { usePrefs } from "../modes/PrefsContext";
import { useCaption } from "../voice/CaptionContext";
import { Caption } from "./Caption";
import { MicButton } from "./MicButton";

// Fixed frame around every screen. Positions never change between screens,
// because seniors remember where buttons are: Settings top-right,
// Home bottom-left, Mic bottom-centre, Help bottom-right.
export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { practice } = usePrefs();
  const { pathname } = useLocation();
  const { caption } = useCaption();

  const barButton =
    "flex min-h-14 min-w-[4.5rem] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[0.8rem] font-semibold";

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col">
      {/* In practice mode the whole header turns yellow and says PRACTICE, on every screen,
          without taking extra height from the screen below. */}
      <header
        className={`sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-1 ${
          practice ? "border-b-4 border-yellow-600 bg-practice text-ink" : "bg-brand text-white"
        }`}
      >
        <span className="text-[1.1rem] font-bold leading-tight" role={practice ? "note" : undefined}>
          {practice ? t("app.practiceBanner") : t("app.name")}
        </span>
        <Link
          to="/settings"
          data-guide-id="global.settings"
          className={`flex min-h-[56px] shrink-0 items-center gap-2 rounded-xl px-3 text-[0.9rem] font-semibold ${practice ? "hover:bg-black/10" : "hover:bg-white/10"}`}
        >
          <Settings aria-hidden size="1.3em" />
          {t("common.settings")}
        </Link>
      </header>

      {/* Bottom padding keeps content clear of the fixed bar, and of the caption when one is shown. */}
      <main className={`flex-1 px-4 pt-4 ${caption ? "pb-[14rem]" : "pb-[7.5rem]"}`}>{children}</main>

      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[480px]">
        <Caption />
        <nav className="flex items-end justify-between border-t-2 border-line bg-white px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <Link
            to="/"
            data-guide-id="global.home"
            aria-current={pathname === "/" ? "page" : undefined}
            className={`${barButton} ${pathname === "/" ? "bg-stone-100 text-brand" : "text-ink"}`}
          >
            <House aria-hidden size="1.6em" />
            {t("common.home")}
          </Link>
          <MicButton />
          <Link to="/help" data-guide-id="global.help" className={`${barButton} text-help`}>
            <CircleHelp aria-hidden size="1.6em" />
            {t("common.help")}
          </Link>
        </nav>
      </div>
    </div>
  );
}
