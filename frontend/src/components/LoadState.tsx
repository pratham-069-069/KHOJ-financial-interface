import { RefreshCw, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { AsyncState } from "../lib/useAsync";
import { ActionButton } from "./ActionButton";

/** Shows loading text or a plain-words error with Try again; otherwise renders children. */
export function LoadState({ states, children }: { states: AsyncState<unknown>[]; children: () => ReactNode }) {
  const { t } = useTranslation();
  if (states.some((s) => s.error)) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-line bg-white p-5 text-center">
        <WifiOff aria-hidden size="2.2em" className="text-help" />
        <p>{t("common.loadError")}</p>
        <ActionButton label={t("common.retry")} icon={RefreshCw} onClick={() => states.forEach((s) => s.reload())} />
      </div>
    );
  }
  if (states.some((s) => s.data === undefined)) {
    return <p role="status" className="py-6 text-center text-ink-soft">{t("common.loading")}</p>;
  }
  return <>{children()}</>;
}
