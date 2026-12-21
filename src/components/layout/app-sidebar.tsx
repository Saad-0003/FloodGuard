"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const GROUPS = ["Workspace", "Analysis", "System"] as const;

interface AppSidebarProps {
  onNavigate?: () => void;
  className?: string;
  collapsed?: boolean;
  onToggle?: () => void;
}

export function AppMobileNav({ onNavigate, className }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className={cn("flex flex-col gap-1", className)}>
      {GROUPS.map((group) => (
        <div key={group}>
          <p className="mb-0.5 px-3 text-[11px] font-medium uppercase leading-none tracking-wide text-muted-foreground/80">{group}</p>
          <div className="flex flex-col">
            {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center gap-2.5 rounded-lg px-3 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-surface-3 hover:text-foreground",
                  )}
                >
                  <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-primary" : "text-muted-foreground/80")} />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function AppSidebar({ collapsed, onNavigate, className }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <div className={cn("flex h-full flex-col bg-surface-1 text-foreground", className)}>
      <Link href="/" aria-label="FloodGuard AI home" className="flex h-14 shrink-0 items-center overflow-hidden border-b px-4 focus-visible:outline-offset-[-3px]">
        <Logo compact className={cn(
          "whitespace-nowrap [&>div:last-child]:transition-opacity [&>div:last-child]:duration-150",
          collapsed ? "[&>div:last-child]:opacity-0" : "[&>div:last-child]:delay-75"
        )} />
      </Link>
      <nav aria-label="Workspace" className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-5">
        {NAV_ITEMS.map(({ href, icon: Icon, label, group, description }) => (
          <Tooltip key={href}>
            <TooltipTrigger asChild>
              <Link href={href} onClick={onNavigate}
                aria-label={label} aria-current={pathname === href ? "page" : undefined}
                className={cn(
                  "flex min-h-11 shrink-0 items-center gap-3 overflow-hidden whitespace-nowrap rounded-lg border pl-[13px] text-sm font-medium transition-colors duration-150 ease-survey focus-visible:ring-2 focus-visible:ring-ring",
                  group === "System" && "mt-auto",
                  pathname === href
                    ? "border-primary/20 bg-primary/10 text-primary hover:bg-primary/15"
                    : "border-transparent text-muted-foreground hover:bg-surface-3 hover:text-foreground"
                )}>
                <Icon size={19} className="shrink-0" aria-hidden />
                <span className={cn("transition-opacity duration-150", collapsed ? "opacity-0" : "delay-75")}>{label}</span>
              </Link>
            </TooltipTrigger>
            {collapsed && (
              <TooltipContent side="right" sideOffset={14}>
                <span className="block text-sm font-medium">{label}</span>
                <span className="text-muted-foreground">{description}</span>
              </TooltipContent>
            )}
          </Tooltip>
        ))}
      </nav>
    </div>
  );
}
