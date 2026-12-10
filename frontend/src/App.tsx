import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { Balance } from "./screens/Balance";
import { Help } from "./screens/Help";
import { History } from "./screens/History";
import { Home } from "./screens/Home";
import { Onboarding } from "./screens/Onboarding";
import { Practice } from "./screens/Practice";
import { PayBill } from "./screens/PayBill";
import { ScamCheck } from "./screens/ScamCheck";
import { SendMoney } from "./screens/SendMoney";
import { Settings } from "./screens/Settings";
import { usePrefs } from "./modes/PrefsContext";

export function App() {
  const { onboarded } = usePrefs();
  // First run (or "answer the setup questions again"): onboarding replaces every screen.
  if (!onboarded) return <Onboarding />;

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/send" element={<SendMoney key="send" />} />
        <Route path="/family" element={<SendMoney key="family" familyOnly />} />
        <Route path="/bill" element={<PayBill />} />
        <Route path="/balance" element={<Balance />} />
        <Route path="/history" element={<History />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/scam-check" element={<ScamCheck />} />
        <Route path="/help" element={<Help />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </AppShell>
  );
}
