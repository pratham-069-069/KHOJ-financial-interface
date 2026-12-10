import { Delete } from "lucide-react";
import { useTranslation } from "react-i18next";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** Big number keypad for amounts and the (fake) PIN. Delete is labelled in words. */
export function Keypad({ onDigit, onDelete, guidePrefix }: { onDigit: (d: string) => void; onDelete: () => void; guidePrefix: string }) {
  const { t } = useTranslation();
  const base =
    "flex min-h-[56px] h-[2.75rem] items-center justify-center rounded-2xl border-2 border-line bg-white font-bold active:bg-stone-200";
  const key = `${base} text-[1.5rem]`;
  return (
    <div className="grid grid-cols-3 gap-1.5" data-guide-id={`${guidePrefix}.keypad`}>
      {DIGITS.map((d) => (
        <button key={d} type="button" className={key} onClick={() => onDigit(d)}>
          {d}
        </button>
      ))}
      <span aria-hidden />
      <button type="button" className={key} onClick={() => onDigit("0")}>
        0
      </button>
      <button type="button" className={`${base} flex-col gap-0 text-[0.75rem] leading-tight`} onClick={onDelete}>
        <Delete aria-hidden size="1.4rem" />
        {t("common.delete")}
      </button>
    </div>
  );
}
