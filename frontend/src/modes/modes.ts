// Simple / Standard mode settings. Picked by onboarding (not by age alone);
// the user can switch at any time in Settings.

export type ModeId = "simple" | "standard";

export interface ModeSettings {
  /** Root font size in px. Everything sized in rem scales with it. */
  rootFontPx: number;
  /** Show secondary actions (Passbook, Practice, Scam check) on Home. */
  showSecondaryActions: boolean;
  /** Allow typing phone numbers when sending money (Simple: contacts only). */
  allowTypedPayee: boolean;
  /** Home layout: one big button per row, or a 2×2 grid. */
  homeLayout: "list" | "grid";
}

export const MODES: Record<ModeId, ModeSettings> = {
  simple: { rootFontPx: 20, showSecondaryActions: false, allowTypedPayee: false, homeLayout: "list" },
  standard: { rootFontPx: 17, showSecondaryActions: true, allowTypedPayee: true, homeLayout: "grid" },
};

export const DEFAULT_MODE: ModeId = "simple";

/** Extra text size chosen in Settings, on top of the mode's base size. */
export const TEXT_SIZES = {
  normal: 1,
  large: 1.15,
  larger: 1.3,
} as const;

export type TextSize = keyof typeof TEXT_SIZES;
