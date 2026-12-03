"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const GROUPS = ["Workspace", "Analysis", "System"] as const;

interface AppSidebarProps {
  onNavigate?: () => void;
  className?: string;
  collapsed?: boolean;
  onToggle?: () => void;
}

export function AppSidebar({ onNavigate, className, collapsed = false, onToggle }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <div className={cn("flex h-full flex-col bg-ops-900 text-slate-300", className)}>
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-ops-700 px-3">
        <Link href="/" onClick={onNavigate} aria-label="FloodGuard AI home">
          <Logo tone="light" compact />
        </Link>
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="shrink-0 rounded-sm p-1.5 text-slate-500 transition-colors hover:bg-ops-700 hover:text-slate-100"
          >
            {collapsed ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      <div className="shrink-0 border-b border-ops-700 px-4 py-3">
        <p className="font-mono text-[9px] uppercase leading-relaxed tracking-tech text-slate-500">
          AI-Powered Flood Intelligence<br />for Pakistan
        </p>
      </div>

      <nav className="fg-scrollbar flex flex-1 flex-col space-y-4 overflow-y-auto px-2 py-4" aria-label="Main navigation">
        {GROUPS.map((group) => (
          <div key={group} className={cn(group === "System" && "mt-auto pt-2")}>
            <p className="mb-1.5 px-3 font-mono text-[9px] font-medium uppercase tracking-tech text-slate-600">
              {group}
            </p>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    title={item.description}
                    className={cn(
                      "relative flex items-center gap-2.5 rounded-sm px-3 py-2 text-[12px] font-medium transition-colors",
                      active
                        ? "bg-signal-green/10 text-signal-green"
                        : "text-slate-400 hover:bg-ops-700/70 hover:text-slate-100",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    {active && <span className="absolute bottom-1.5 left-0 top-1.5 w-[2px] bg-signal-green" aria-hidden />}
                    <Icon className={cn("h-[15px] w-[15px] shrink-0", active ? "text-signal-green" : "text-slate-500")} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-ops-700 px-4 py-3">
        <div className="space-y-1 font-mono text-[9px] tracking-tight text-slate-500">
          <div className="flex items-center justify-between">
            <span>DATA</span>
            <span className="flex items-center gap-1.5 text-signal-amber"><i className="h-1 w-1 bg-signal-amber" />DEMO</span>
          </div>
          <div className="flex items-center justify-between">
            <span>BASEMAP</span>
            <span className="text-slate-300">OSM</span>
          </div>
          <div className="flex items-center justify-between">
            <span>MODELS</span>
            <span className="flex items-center gap-1.5 text-slate-300"><i className="h-1 w-1 bg-slate-500" />OFFLINE</span>
          </div>
        </div>
        <p className="mt-2 border-t border-ops-700 pt-2 font-mono text-[8px] text-slate-600">FLOODGUARD AI · V0.1.0</p>
      </div>
    </div>
  );
}
