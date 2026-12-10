import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Contact } from "../api/bank";
import { contactName } from "../lib/contacts";
import { usePrefs } from "../modes/PrefsContext";
import { Avatar } from "./Avatar";

export function ContactCard({ contact, onSelect }: { contact: Contact; onSelect: () => void }) {
  const { t } = useTranslation();
  const { language } = usePrefs();
  const name = contactName(contact, language);
  return (
    <button
      type="button"
      onClick={onSelect}
      data-guide-id={`send_money.contact_${contact.id}`}
      className="flex min-h-14 w-full items-center gap-4 rounded-2xl border-[3px] border-line bg-white px-4 py-3 text-left active:scale-[0.98] transition-transform"
    >
      <Avatar name={name} color={contact.color} photo={contact.photo} />
      <span className="flex flex-1 flex-col">
        <span className="text-[1.15rem] font-bold">{name}</span>
        <span className="text-[0.9rem] text-ink-soft">{t(`relation.${contact.relation}`)}</span>
      </span>
      <ChevronRight aria-hidden size="1.5em" className="text-ink-soft" />
    </button>
  );
}
