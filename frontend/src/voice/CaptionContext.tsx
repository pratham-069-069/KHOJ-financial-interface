import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

// Every spoken reply is also shown as big text. Captions never auto-dismiss.
export interface Caption {
  text: string;
  /** What the guide heard the user say, shown above the reply. */
  heard?: string;
  /** Plays the reply again ("Say again"). */
  replay?: () => void;
}

interface CaptionValue {
  caption: Caption | null;
  showCaption: (text: string, extra?: Omit<Caption, "text">) => void;
  clearCaption: () => void;
}

const CaptionContext = createContext<CaptionValue | null>(null);

export function CaptionProvider({ children }: { children: ReactNode }) {
  const [caption, setCaption] = useState<Caption | null>(null);
  const showCaption = useCallback((text: string, extra?: Omit<Caption, "text">) => setCaption({ text, ...extra }), []);
  const clearCaption = useCallback(() => setCaption(null), []);
  const value = useMemo(() => ({ caption, showCaption, clearCaption }), [caption, showCaption, clearCaption]);
  return <CaptionContext.Provider value={value}>{children}</CaptionContext.Provider>;
}

export function useCaption() {
  const ctx = useContext(CaptionContext);
  if (!ctx) throw new Error("useCaption must be used inside CaptionProvider");
  return ctx;
}
