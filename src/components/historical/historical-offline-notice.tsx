"use client";

import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface HistoricalOfflineNoticeProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Dismissible dark surface modal shown when the public archive cannot be
 * reached (offline, timeout, request failure) and bundled sample records are used.
 */
export function HistoricalOfflineNotice({ open, onOpenChange }: HistoricalOfflineNoticeProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-line-strong bg-surface-2">
        <DialogHeader className="gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line-strong bg-surface-3 text-primary">
            <WifiOff className="h-5 w-5" />
          </div>
          <div>
            <DialogTitle>Archive unavailable</DialogTitle>
            <DialogDescription className="mt-1">
              Showing sample records while the public flood archive is unavailable.
            </DialogDescription>
          </div>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Dismiss
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
