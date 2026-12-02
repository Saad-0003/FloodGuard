import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO } from "date-fns";
import type { RiskLevel } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-PK").format(value);
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-PK", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatDate(value: string, pattern = "dd MMM yyyy"): string {
  try {
    return format(parseISO(value), pattern);
  } catch {
    return value;
  }
}

export const RISK_COLORS: Record<RiskLevel, string> = {
  "Very Low": "#16a34a",
  Low: "#84cc16",
  Moderate: "#eab308",
  High: "#f97316",
  "Very High": "#dc2626",
};

export const RISK_HEX: Record<RiskLevel, string> = RISK_COLORS;

export const RISK_ORDER: RiskLevel[] = [
  "Very Low",
  "Low",
  "Moderate",
  "High",
  "Very High",
];

export function riskFromScore(score: number): RiskLevel {
  if (score < 20) return "Very Low";
  if (score < 40) return "Low";
  if (score < 60) return "Moderate";
  if (score < 80) return "High";
  return "Very High";
}

export function scoreFromRisk(risk: RiskLevel): number {
  const map: Record<RiskLevel, number> = {
    "Very Low": 12,
    Low: 32,
    Moderate: 52,
    High: 72,
    "Very High": 89,
  };
  return map[risk];
}

export function relativeTime(value: string): string {
  try {
    const date = parseISO(value);
    const diff = Date.now() - date.getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    return format(date, "dd MMM");
  } catch {
    return value;
  }
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
