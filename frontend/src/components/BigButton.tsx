import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

type Tone = "send" | "bill" | "balance" | "family" | "neutral";

const toneClass: Record<Tone, string> = {
  send: "bg-send text-white",
  bill: "bg-bill text-white",
  balance: "bg-balance text-white",
  family: "bg-family text-white",
  neutral: "bg-white text-ink border-2 border-line",
};

interface Props {
  to: string;
  label: string;
  icon: LucideIcon;
  tone?: Tone;
  /** "row": icon left, text right, full width. "tile": icon above text. */
  shape?: "row" | "tile";
  /** Stable id the voice guide uses to highlight this button. */
  guideId?: string;
}

export function BigButton({ to, label, icon: Icon, tone = "neutral", shape = "row", guideId }: Props) {
  const layout =
    shape === "row"
      ? "flex-row gap-4 px-5 min-h-[4rem] text-left"
      : "flex-col justify-center gap-2 px-3 min-h-[7rem] text-center";
  return (
    <Link
      to={to}
      data-guide-id={guideId}
      className={`flex min-h-14 items-center rounded-2xl font-semibold shadow-sm active:scale-[0.98] transition-transform ${layout} ${toneClass[tone]}`}
    >
      <Icon aria-hidden className="shrink-0" size={shape === "row" ? "1.6em" : "2em"} strokeWidth={2.25} />
      <span className="text-[1.1rem] leading-tight">{label}</span>
    </Link>
  );
}
