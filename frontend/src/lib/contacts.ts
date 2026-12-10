import type { Contact } from "../api/bank";
import type { LanguageCode } from "../i18n/languages";

export const contactName = (c: Contact, lang: LanguageCode) => c.name[lang] ?? c.name["en-IN"];
