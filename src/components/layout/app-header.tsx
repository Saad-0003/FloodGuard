"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import { Bell, ChevronRight, CircleHelp, Database, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Settings2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LocationSearch } from "@/components/map/location-search";
import { useAppStore } from "@/lib/store/app-store";
import { PAGE_META } from "@/lib/navigation";
import type { SearchResult } from "@/lib/types";
import { relativeTime } from "@/lib/utils";

interface AppHeaderProps {
  onMenuClick: () => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export function AppHeader({ onMenuClick, sidebarCollapsed = false, onToggleSidebar }: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { notifications, markNotificationsRead } = useAppStore();
  const [today, setToday] = useState("");
  const unread = notifications.filter((n) => !n.read).length;
  const meta = PAGE_META[pathname] ?? { title: "Workspace", description: "FloodGuard AI" };

  useEffect(() => {
    setToday(format(new Date(), "EEE dd MMM yyyy"));
  }, []);

  function handleLocationSelect(result: SearchResult) {
    const params = new URLSearchParams();
    params.set("loc", result.id);
    params.set("lat", String(result.latitude));
    params.set("lng", String(result.longitude));
    params.set("name", result.name);
    params.set("province", result.province);
    router.push(`/risk-map?${params.toString()}`);
  }

  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b border-ops-700 bg-ops-800 px-3 text-slate-300 lg:px-4">
      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:bg-ops-700 hover:text-white lg:hidden" onClick={onMenuClick} aria-label="Open navigation">
        <Menu className="h-4 w-4" />
      </Button>

      {onToggleSidebar && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="hidden h-8 w-8 text-slate-300 hover:bg-ops-700 hover:text-white lg:inline-flex"
              onClick={onToggleSidebar}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}</TooltipContent>
        </Tooltip>
      )}

      <div className="hidden min-w-0 shrink-0 items-center gap-1.5 font-mono text-[10px] uppercase tracking-tight md:flex">
        <Link href="/" className="text-slate-500 transition-colors hover:text-slate-200">FG/</Link>
        <ChevronRight className="h-3 w-3 text-slate-600" />
        <span className="truncate text-slate-100">{meta.title}</span>
      </div>

      <div className="mx-auto hidden w-full max-w-sm md:block lg:max-w-md">
        <LocationSearch onSelect={handleLocationSelect} placeholder="Search city or district…" compact showOnlineOption />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="hidden items-center gap-2 rounded-sm border border-signal-amber/30 bg-signal-amber/10 px-2 py-1 font-mono text-[9px] uppercase tracking-tech text-signal-amber transition-colors hover:bg-signal-amber/15 sm:flex"
            >
              <Database className="h-3 w-3" /> DATA: DEMO
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 border-ops-600 bg-ops-800 p-0 text-slate-200">
            <div className="border-b border-ops-700 px-3 py-2.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-tech text-signal-amber">Data provenance</p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                This workspace runs on illustrative local demo data. No live monitoring, verified risk rankings, or trained model outputs are connected.
              </p>
            </div>
            <div className="divide-y divide-ops-700 font-mono text-[10px]">
              {[
                ["BASEMAP", "OpenStreetMap"],
                ["DATASETS", "Local demo"],
                ["MODELS", "Not connected"],
                ["API", "Demo adapter"],
              ].map(([key, value]) => (
                <div key={key} className="flex items-center justify-between px-3 py-2">
                  <span className="text-slate-500">{key}</span>
                  <span className="text-slate-200">{value}</span>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <div className="hidden font-mono text-[10px] text-slate-400 xl:block">
          <span className="text-slate-100">{today || "—"}</span>
          <span className="ml-2 text-slate-600">PKT</span>
        </div>

        <div className="mx-1 hidden h-5 w-px bg-ops-700 sm:block" />

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative h-8 w-8 text-slate-300 hover:bg-ops-700 hover:text-white" aria-label="Notifications">
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-none bg-signal-orange" />}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 border-ops-600 bg-ops-800 p-0 text-slate-200">
            <div className="flex items-center justify-between border-b border-ops-700 px-3 py-2.5">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-tech text-slate-100">Activity log</p>
                <p className="text-[10px] text-slate-500">Demo workspace events</p>
              </div>
              {unread > 0 && <Button variant="link" className="h-auto p-0 font-mono text-[10px] text-signal-green" onClick={markNotificationsRead}>MARK READ</Button>}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <div key={n.id} className="flex gap-2.5 border-b border-ops-700/60 px-3 py-2.5 last:border-0">
                  <span className={`mt-1 h-1.5 w-1.5 shrink-0 ${n.read ? "bg-slate-600" : "bg-signal-green"}`} />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-100">{n.title}</p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">{n.description}</p>
                    <p className="mt-1 font-mono text-[9px] text-slate-600">{relativeTime(n.time)}</p>
                  </div>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-sm outline-none ring-offset-ops-800 focus-visible:ring-1 focus-visible:ring-signal-green" aria-label="User menu">
              <Avatar className="h-7 w-7 rounded-sm border border-ops-600">
                <AvatarFallback className="rounded-sm bg-ops-700 font-mono text-[9px] text-slate-200">FG</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 border-ops-600 bg-ops-800 text-slate-200">
            <DropdownMenuLabel className="font-mono text-[10px] text-slate-400">
              DEMO USER<br /><span className="font-sans text-[10px] font-normal normal-case text-slate-500">frontend@floodguard.demo</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-ops-700" />
            <DropdownMenuItem className="font-mono text-[10px] uppercase tracking-tight" onClick={() => router.push("/settings")}><UserRound /> Profile</DropdownMenuItem>
            <DropdownMenuItem className="font-mono text-[10px] uppercase tracking-tight" onClick={() => router.push("/settings")}><Settings2 /> Preferences</DropdownMenuItem>
            <DropdownMenuItem className="font-mono text-[10px] uppercase tracking-tight" onClick={() => router.push("/settings")}><CircleHelp /> About</DropdownMenuItem>
            <DropdownMenuSeparator className="bg-ops-700" />
            <DropdownMenuItem className="font-mono text-[10px] uppercase tracking-tight" onSelect={() => toast.info("Demo mode", { description: "There is no account or sign-out in this frontend demo." })}>
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
