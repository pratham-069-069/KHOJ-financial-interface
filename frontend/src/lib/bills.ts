import { Droplet, Flame, Smartphone, Zap, type LucideIcon } from "lucide-react";
import type { BillType } from "../api/bank";

export const BILL_ICON: Record<BillType, LucideIcon> = {
  electricity: Zap,
  gas: Flame,
  mobile: Smartphone,
  water: Droplet,
};

export const BILL_COLOR: Record<BillType, string> = {
  electricity: "#a16207",
  gas: "#c2410c",
  mobile: "#4338ca",
  water: "#0369a1",
};
