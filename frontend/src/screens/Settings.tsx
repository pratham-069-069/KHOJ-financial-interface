import { Check, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { bankApi } from "../api/bank";
import { ActionButton } from "../components/ActionButton";
import { BackLink } from "../components/BackLink";
import { LANGUAGES } from "../i18n/languages";
import { contactName } from "../lib/contacts";
import { formatRupees } from "../lib/format";
import { LARGE_AMOUNT_RUPEES } from "../lib/safety";
import { useAsync } from "../lib/useAsync";
import { usePrefs, type VoiceSpeed } from "../modes/PrefsContext";
import { TEXT_SIZES, type ModeId, type TextSize } from "../modes/modes";

export function Settings() {
  const { t } = useTranslation();
  const prefs = usePrefs();
  const contacts = useAsync(() => bankApi.contacts(false), []);
  const family = contacts.data?.filter((c) => c.isFamily) ?? [];

  const modes: { id: ModeId; title: string; desc: string }[] = [
    { id: "simple", title: t("settings.simple"), desc: t("settings.simpleDesc") },
    { id: "standard", title: t("settings.standard"), desc: t("settings.standardDesc") },
  ];
  const textSizes: { id: TextSize; title: string }[] = [
    { id: "normal", title: t("settings.textNormal") },
    { id: "large", title: t("settings.textLarge") },
    { id: "larger", title: t("settings.textLarger") },
  ];
  const speeds: { id: VoiceSpeed; title: string }[] = [
    { id: "slow", title: t("settings.slow") },
    { id: "normal", title: t("settings.normalSpeed") },
  ];

  return (
    <div>
      <BackLink />
      <h1 className="mb-4 text-[1.3rem] font-bold">{t("settings.title")}</h1>

      <Group title={t("settings.language")}>
        {LANGUAGES.map((l) => (
          <Choice
            key={l.code}
            selected={prefs.language === l.code}
            onSelect={() => prefs.setLanguage(l.code)}
            title={l.label}
            lang={l.code}
            guideId={`settings.language_${l.code}`}
          />
        ))}
      </Group>

      <Group title={t("settings.mode")}>
        {modes.map((m) => (
          <Choice
            key={m.id}
            selected={prefs.mode === m.id}
            onSelect={() => prefs.setMode(m.id)}
            title={m.title}
            desc={m.desc}
            guideId={`settings.mode_${m.id}`}
          />
        ))}
      </Group>

      <Group title={t("settings.textSize")}>
        {textSizes.map((s) => (
          <Choice
            key={s.id}
            selected={prefs.textSize === s.id}
            onSelect={() => prefs.update({ textSize: s.id })}
            title={s.title}
            sample={TEXT_SIZES[s.id]}
            guideId={`settings.text_${s.id}`}
          />
        ))}
      </Group>

      <Group title={t("settings.voice")}>
        <Choice
          selected={prefs.voiceOn}
          onSelect={() => prefs.update({ voiceOn: true })}
          title={t("settings.on")}
          desc={t("settings.voiceOnDesc")}
          guideId="settings.voice_on"
        />
        <Choice selected={!prefs.voiceOn} onSelect={() => prefs.update({ voiceOn: false })} title={t("settings.off")} guideId="settings.voice_off" />
      </Group>

      {prefs.voiceOn && (
        <Group title={t("settings.voiceSpeed")}>
          {speeds.map((s) => (
            <Choice
              key={s.id}
              selected={prefs.voiceSpeed === s.id}
              onSelect={() => prefs.update({ voiceSpeed: s.id })}
              title={s.title}
              guideId={`settings.speed_${s.id}`}
            />
          ))}
        </Group>
      )}

      <Group title={t("settings.practice")}>
        <Choice
          selected={prefs.practice}
          onSelect={() => prefs.setPractice(true)}
          title={t("settings.on")}
          desc={t("settings.practiceDesc")}
          guideId="settings.practice_on"
        />
        <Choice selected={!prefs.practice} onSelect={() => prefs.setPractice(false)} title={t("settings.off")} guideId="settings.practice_off" />
      </Group>

      {family.length > 0 && (
        <Group title={t("helper.title")}>
          <p className="text-[0.9rem]">{t("helper.explain", { amount: formatRupees(LARGE_AMOUNT_RUPEES, prefs.language) })}</p>
          {family.map((c) => (
            <Choice
              key={c.id}
              selected={prefs.helperId === c.id}
              onSelect={() => prefs.update({ helperId: c.id })}
              title={contactName(c, prefs.language)}
              desc={t(`relation.${c.relation}`)}
              guideId={`settings.helper_${c.id}`}
            />
          ))}
          <Choice
            selected={prefs.helperId === null}
            onSelect={() => prefs.update({ helperId: null })}
            title={t("helper.none")}
            guideId="settings.helper_none"
          />
          <p className="text-[0.85rem] text-ink-soft">{t("helper.demoNote")}</p>
        </Group>
      )}

      <ActionButton
        label={t("settings.setupAgain")}
        icon={RotateCcw}
        variant="secondary"
        onClick={() => prefs.update({ onboarded: false })}
        guideId="settings.setup_again"
      />
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="mb-6">
      <legend className="mb-2 text-[1.05rem] font-semibold">{title}</legend>
      <div className="flex flex-col gap-2" role="radiogroup">
        {children}
      </div>
    </fieldset>
  );
}

interface ChoiceProps {
  selected: boolean;
  onSelect: () => void;
  title: string;
  desc?: string;
  lang?: string;
  /** For text size options: show a sample letter at that scale. */
  sample?: number;
  guideId?: string;
}

// Selected state is shown with a tick and the word in bold, not only colour.
function Choice({ selected, onSelect, title, desc, lang, sample, guideId }: ChoiceProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      data-guide-id={guideId}
      className={`flex min-h-14 items-center gap-3 rounded-2xl border-[3px] px-4 py-3 text-left ${
        selected ? "border-brand bg-emerald-50" : "border-line bg-white"
      }`}
    >
      <span
        aria-hidden
        className={`flex h-[1.6rem] w-[1.6rem] shrink-0 items-center justify-center rounded-full border-[3px] ${
          selected ? "border-brand bg-brand text-white" : "border-stone-400"
        }`}
      >
        {selected && <Check size="0.9em" strokeWidth={4} />}
      </span>
      <span className="flex flex-1 flex-col">
        <span lang={lang} className={`text-[1.05rem] ${selected ? "font-bold" : "font-medium"}`}>
          {title}
        </span>
        {desc && <span className="text-[0.85rem] text-ink-soft">{desc}</span>}
      </span>
      {sample !== undefined && (
        <span aria-hidden className="font-bold" style={{ fontSize: `${1.2 * sample}rem` }}>
          A
        </span>
      )}
    </button>
  );
}
