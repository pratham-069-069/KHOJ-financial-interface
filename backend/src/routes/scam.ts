// POST /api/scam-check {text} → {verdict, reasons}. The text is never stored or logged.
import { Router } from "express";
import { checkForScam } from "../scam/detector.js";

export const scamRouter = Router();

scamRouter.post("/", (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.slice(0, 3000) : "";
  if (!text.trim()) {
    res.status(400).json({ error: "no_text" });
    return;
  }
  res.json(checkForScam(text));
});
