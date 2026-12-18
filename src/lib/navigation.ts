import {
  Activity, BarChart3, FileText, History, Map, Settings2, Building2,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  group: "Workspace" | "Analysis" | "System";
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", icon: BarChart3, group: "Workspace", description: "Demo analytics dashboard" },
  { href: "/risk-map", label: "Risk Map", icon: Map, group: "Workspace", description: "Interactive demo geospatial workspace" },
  { href: "/ai-prediction", label: "AI Prediction", icon: Activity, group: "Analysis", description: "Tehsil-level flood-frequency assessment" },
  { href: "/property-exposure", label: "Property Exposure", icon: Building2, group: "Analysis", description: "Illustrative exposure assessment" },
  { href: "/historical-floods", label: "Historical Floods", icon: History, group: "Analysis", description: "Sample event timeline and comparison" },
  { href: "/reports", label: "Reports", icon: FileText, group: "Analysis", description: "Demo report centre" },
  { href: "/settings", label: "Settings", icon: Settings2, group: "System", description: "Preferences and attribution" },
];

export const PAGE_META: Record<string, { title: string; description: string }> = {
  "/": { title: "Overview", description: "Demo analytics snapshot" },
  "/risk-map": { title: "Risk Map", description: "Interactive demo map" },
  "/ai-prediction": { title: "AI Prediction", description: "Tehsil-level flood-frequency assessment" },
  "/property-exposure": { title: "Property Exposure", description: "Illustrative exposure assessment" },
  "/historical-floods": { title: "Historical Floods", description: "Sample event archive" },
  "/reports": { title: "Reports", description: "Demo report centre" },
  "/settings": { title: "Settings", description: "Application preferences" },
};
