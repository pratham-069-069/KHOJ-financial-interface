import "dotenv/config";
import express from "express";
import cors from "cors";
import { bankRouter } from "./routes/bank.js";
import { scamRouter } from "./routes/scam.js";
import { voiceRouter } from "./routes/voice.js";

const app = express();
app.use(cors());
// JSON parsing is per-route: /api/voice takes raw audio.
app.use("/api/bank", express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});
app.use("/api/bank", bankRouter);
app.use("/api/voice", voiceRouter);
app.use("/api/scam-check", express.json({ limit: "20kb" }), scamRouter);

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => {
  console.log(`KHOJ 240 backend on http://localhost:${port}`);
});
