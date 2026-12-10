import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

/** Back button at the top-left of every inner screen. Inside a flow, pass onBack to go one step back. */
export function BackLink({ onBack }: { onBack?: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const goBack = onBack ?? (() => (window.history.length > 1 ? navigate(-1) : navigate("/")));
  return (
    <button
      type="button"
      data-guide-id="global.back"
      onClick={goBack}
      className="mb-2 flex min-h-[56px] items-center gap-2 rounded-xl pr-4 text-[1rem] font-semibold text-brand"
    >
      <ArrowLeft aria-hidden size="1.4em" />
      {t("common.back")}
    </button>
  );
}
