import { useCallback, useState } from "react";
import { bankApi, type Notice } from "../api/bank";
import { usePrefs } from "../modes/PrefsContext";
import { useAsync } from "./useAsync";

// Which messages have been opened is kept on the phone (message ids only, nothing personal).
const SEEN_KEY = "khoj240.seenNotices";
const MAX_SEEN = 200;

function readSeen(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]") as unknown;
    return new Set(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

function writeSeen(ids: Set<string>) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...ids].slice(-MAX_SEEN)));
  } catch {
    // Storage blocked: messages just show as new again next time.
  }
}

/** Testing day reset: every message is new again. */
export function clearSeenNotices() {
  try {
    localStorage.removeItem(SEEN_KEY);
  } catch {
    // ignore
  }
}

/** Messages for the current account (main or practice) and how many are new. */
export function useNotices() {
  const { practice } = usePrefs();
  const state = useAsync<Notice[]>(() => bankApi.notifications(practice), [practice]);
  const notices = state.data;
  const [seen, setSeen] = useState(readSeen);

  const markAllSeen = useCallback(() => {
    if (!notices) return;
    const next = new Set([...readSeen(), ...notices.map((n) => n.id)]);
    writeSeen(next);
    setSeen(next);
  }, [notices]);

  const unread = notices?.filter((n) => !seen.has(n.id)).length ?? 0;
  return { state, notices, unread, isNew: (id: string) => !seen.has(id), markAllSeen };
}
