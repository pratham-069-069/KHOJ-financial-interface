import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { initI18n } from "./i18n";
import { loadPrefs, PrefsProvider } from "./modes/PrefsContext";
import { CaptionProvider } from "./voice/CaptionContext";
import "./index.css";

const prefs = loadPrefs();
void initI18n(prefs.language);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PrefsProvider initial={prefs}>
      <CaptionProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </CaptionProvider>
    </PrefsProvider>
  </StrictMode>,
);
