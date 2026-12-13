import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { bankApi, MAX_SEND_AMOUNT, type Contact } from "../api/bank";
import { ActionButton } from "../components/ActionButton";
import { Avatar } from "../components/Avatar";
import { BackLink } from "../components/BackLink";
import { Checkout } from "../components/Checkout";
import { ContactCard } from "../components/ContactCard";
import { Keypad } from "../components/Keypad";
import { LoadState } from "../components/LoadState";
import { contactName } from "../lib/contacts";
import { formatRupees } from "../lib/format";
import { isLargeAmount } from "../lib/safety";
import { useAsync } from "../lib/useAsync";
import { usePrefs } from "../modes/PrefsContext";

const MAX_DIGITS = String(MAX_SEND_AMOUNT).length;

/**
 * Send money: pick a saved contact (no typing numbers) → amount → checkout.
 * `familyOnly` is the "Send to family" button on Home.
 */
export function SendMoney({ familyOnly = false }: { familyOnly?: boolean }) {
  const { t } = useTranslation();
  const { language, practice, helperId } = usePrefs();
  const contacts = useAsync(() => bankApi.contacts(practice), [practice]);
  const account = useAsync(() => bankApi.account(practice), [practice]);

  const [contact, setContact] = useState<Contact>();
  const [digits, setDigits] = useState("");
  const [checkout, setCheckout] = useState(false);

  const amount = Number(digits || "0");
  const fmt = (n: number) => formatRupees(n, language);

  return (
    <LoadState states={[contacts, account]}>
      {() => {
        const balance = account.data!.balance;

        if (!contact) {
          const list = contacts.data!.filter((c) => !familyOnly || c.isFamily);
          return (
            <div>
              <BackLink />
              <h1 className="mb-4 text-[1.3rem] font-bold">{t("send.chooseContact")}</h1>
              <div className="flex flex-col gap-3">
                {list.map((c) => (
                  <ContactCard key={c.id} contact={c} onSelect={() => setContact(c)} />
                ))}
              </div>
            </div>
          );
        }

        const name = contactName(contact, language);

        if (checkout) {
          const large = isLargeAmount(amount, balance);
          // Trusted family helper (mock): told about large payments, never the PIN.
          const helperContact = large ? contacts.data!.find((c) => c.id === helperId && c.isFamily) : undefined;
          const helper = helperContact && { id: helperContact.id, name: contactName(helperContact, language) };
          const warnings = [
            ...(contact.firstTime ? [t("warn.firstTime", { name })] : []),
            ...(large ? [t("warn.large")] : []),
          ];
          const helperNote = helper ? t(practice ? "warn.helperPractice" : "warn.helper", { name: helper.name }) : undefined;
          return (
            <Checkout
              request={{ kind: "send", contactId: contact.id, amount }}
              visual={<Avatar name={name} color={contact.color} photo={contact.photo} size="4.5rem" />}
              confirmLine={t("send.confirmLine", { name, amount: fmt(amount) })}
              warnings={warnings}
              note={helperNote}
              helper={helper}
              yesLabel={t("send.yes")}
              noLabel={t("send.no")}
              onCancel={() => setCheckout(false)}
              successTitle={t("receipt.sent")}
              counterparty={{ label: t("receipt.to"), value: name }}
            />
          );
        }

        const problem =
          amount > MAX_SEND_AMOUNT ? t("send.overLimit", { amount: fmt(MAX_SEND_AMOUNT) })
          : amount > balance ? t("send.tooMuch")
          : null;

        return (
          // Kept compact so the whole keypad fits above the bottom bar on a small phone in Simple mode.
          <div className="flex flex-col gap-1.5">
            <BackLink onBack={() => { setContact(undefined); setDigits(""); }} />
            <div className="rounded-2xl border-[3px] border-brand bg-white px-3 py-1 text-center">
              <h1 className="text-[0.85rem] leading-tight">
                <span className="font-bold">{name}</span> · {t("send.enterAmount")}
              </h1>
              <output data-guide-id="send_money.amount" className="block text-[1.9rem] font-bold leading-tight">
                {fmt(amount)}
              </output>
              <p className={`text-[0.8rem] ${problem ? "font-bold text-help" : "text-ink-soft"}`} role={problem ? "alert" : undefined}>
                {problem ?? t("send.inAccount", { amount: fmt(balance) })}
              </p>
            </div>
            <ActionButton
              label={t("common.next")}
              icon={ArrowRight}
              onClick={() => setCheckout(true)}
              disabled={amount < 1 || problem !== null}
              guideId="send_money.next"
            />
            <Keypad
              guidePrefix="send_money"
              onDigit={(d) => setDigits((v) => (v.length >= MAX_DIGITS || (v === "" && d === "0") ? v : v + d))}
              onDelete={() => setDigits((v) => v.slice(0, -1))}
            />
          </div>
        );
      }}
    </LoadState>
  );
}
