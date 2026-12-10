import type { LucideIcon } from "lucide-react";

interface Props {
  label: string;
  onClick: () => void;
  icon?: LucideIcon;
  /** primary = the one main action on the screen. */
  variant?: "primary" | "secondary";
  disabled?: boolean;
  guideId?: string;
}

export function ActionButton({ label, onClick, icon: Icon, variant = "primary", disabled, guideId }: Props) {
  const look =
    variant === "primary"
      ? "bg-send text-white disabled:bg-stone-300 disabled:text-stone-600"
      : "bg-white text-ink border-[3px] border-line";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-guide-id={guideId}
      className={`flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl px-4 py-3 text-[1.1rem] font-bold shadow-sm active:scale-[0.98] transition-transform disabled:shadow-none ${look}`}
    >
      {Icon && <Icon aria-hidden size="1.4em" strokeWidth={2.5} />}
      {label}
    </button>
  );
}
