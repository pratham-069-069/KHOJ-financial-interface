// The guide's hands. Kept separate from screens so "guide only" can later become
// "act with confirmation" without rewriting them (CLAUDE.md §12).
// Today the guide can only: go to a screen, go back, or point at a button. It can never pay.
import type { NavigateFunction } from "react-router-dom";
import type { GuideAction } from "./voiceApi";

/** Screen ids shared with the backend brain. */
const SCREEN_ROUTES: Record<string, string> = {
  home: "/",
  profile: "/profile",
  notifications: "/notifications",
  send_money: "/send",
  send_family: "/family",
  pay_bill: "/bill",
  balance: "/balance",
  history: "/history",
  practice: "/practice",
  scam_check: "/scam-check",
  help: "/help",
  settings: "/settings",
};

export function screenFromPath(pathname: string): string {
  return Object.entries(SCREEN_ROUTES).find(([, route]) => route === pathname)?.[0] ?? "home";
}

/**
 * Points at a button with a pulsing outline (see index.css). Waits up to 3 s for it to
 * appear, since screens load their data first. Cleared by the next tap anywhere.
 */
async function highlight(guideId: string) {
  const selector = `[data-guide-id="${CSS.escape(guideId)}"]`;
  let el: HTMLElement | null = null;
  for (let i = 0; i < 30 && !el; i++) {
    el = document.querySelector<HTMLElement>(selector);
    if (!el) await new Promise((r) => setTimeout(r, 100));
  }
  if (!el) return;
  document.querySelectorAll<HTMLElement>("[data-guide-highlight]").forEach((e) => delete e.dataset.guideHighlight);
  const target = el;
  target.dataset.guideHighlight = "true";
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  window.addEventListener("pointerdown", () => delete target.dataset.guideHighlight, { once: true, capture: true });
}

export function performGuideAction(action: GuideAction, navigate: NavigateFunction) {
  if (action.type === "navigate" && action.target) {
    if (action.target === "back") navigate(-1);
    else if (SCREEN_ROUTES[action.target]) navigate(SCREEN_ROUTES[action.target]);
    if (action.highlight) void highlight(action.highlight);
  } else if (action.type === "highlight" && action.target) {
    void highlight(action.target);
  }
}
