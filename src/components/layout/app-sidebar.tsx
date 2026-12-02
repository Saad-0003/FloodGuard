"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, Waves } from "lucide-react";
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
    <div
      className={cn(
        "flex h-full flex-col border-r border-border bg-white text-slate-700 dark:border-white/10 dark:bg-[#0b1a29] dark:text-slate-300",
        className,
      )}
    >
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border px-4 pt-2 dark:border-white/10">
        <Link href="/" onClick={onNavigate} aria-label="FloodGuard AI home">
          <span className="block dark:hidden"><Logo tone="dark" /></span>
          <span className="hidden dark:block"><Logo tone="light" /></span>
        </Link>
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}
      </div>

      <div className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-brand-100 bg-brand-50 px-2.5 py-1.5 dark:border-emerald-400/20 dark:bg-emerald-400/10">
        <Waves className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-emerald-300" />
        <p className="text-[10.5px] leading-snug text-brand-800 dark:text-emerald-100/90">
          AI-Powered Flood Intelligence for Pakistan
        </p>
      </div>

      <nav className="fg-scrollbar flex flex-1 flex-col space-y-3 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {GROUPS.map((group) => (
          <div key={group} className={cn(group === "System" && "mt-auto pt-2")}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground dark:text-slate-500">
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
                      "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors",
                      active
                        ? "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200 dark:bg-emerald-500/15 dark:text-emerald-100 dark:ring-emerald-400/20"
                        : "text-slate-600 hover:bg-accent hover:text-foreground dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon className={cn("h-4 w-4 shrink-0", active ? "text-brand-600 dark:text-emerald-300" : "text-muted-foreground group-hover:text-foreground dark:text-slate-500 dark:group-hover:text-slate-300")} />
                    <span className="truncate">{item.label}</span>
                    {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-600 dark:bg-emerald-300" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-border px-5 py-2.5 dark:border-white/10">
        <p className="text-[10px] text-muted-foreground/70 dark:text-slate-600">FloodGuard AI · Academic CCA · v0.1.0</p>
      </div>
    </div>
  );
}
