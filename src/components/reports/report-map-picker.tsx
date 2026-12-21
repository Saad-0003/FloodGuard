"use client";

import { Suspense } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { PakistanMap } from "@/components/map/pakistan-map";
import { DEMO_LOCATIONS } from "@/data/locations";
import { matchPlace, tehsilForDemoLocation } from "@/lib/location-matching";
import type { ActiveSelection, Province } from "@/lib/types";

export interface ReportPickedLocation {
  latitude: number;
  longitude: number;
  name?: string;
  province?: Province;
  district?: string;
  tehsil?: string;
  locationId?: string;
  matched: boolean;
}

interface ReportMapPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (selection: ReportPickedLocation) => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}

function roundCoordinate(value: number): number {
  return Number(value.toFixed(5));
}

export function ReportMapPicker({
  open,
  onOpenChange,
  onApply,
  returnFocusRef,
}: ReportMapPickerProps) {
  function commit(selection: ReportPickedLocation) {
    onApply(selection);
    onOpenChange(false);
  }

  function pickMarker(item: ActiveSelection) {
    const exact =
      DEMO_LOCATIONS.find((location) => location.id === item.id) ??
      DEMO_LOCATIONS.find((location) => location.id === item.id.replace(/^focus-/, "loc-"));

    if (exact) {
      commit({
        latitude: exact.latitude,
        longitude: exact.longitude,
        name: exact.name,
        province: exact.province,
        district: exact.district,
        tehsil: tehsilForDemoLocation(exact),
        locationId: exact.id,
        matched: true,
      });
      return;
    }

    const match = matchPlace(item.latitude, item.longitude);
    commit({
      latitude: roundCoordinate(item.latitude),
      longitude: roundCoordinate(item.longitude),
      name: match.location?.name ?? item.name,
      province: match.province ?? item.province,
      district: match.district,
      tehsil: match.tehsilName,
      locationId: match.location?.id,
      matched: Boolean(match.location || match.tehsilName),
    });
  }

  function pickPoint(coords: { latitude: number; longitude: number }) {
    const match = matchPlace(coords.latitude, coords.longitude);
    commit({
      latitude: roundCoordinate(coords.latitude),
      longitude: roundCoordinate(coords.longitude),
      name: match.location?.name ?? match.tehsilName,
      province: match.province,
      district: match.district,
      tehsil: match.tehsilName,
      locationId: match.location?.id,
      matched: Boolean(match.location || match.tehsilName),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-4xl lg:max-h-[94dvh] lg:max-w-[min(1120px,92vw)] lg:overflow-y-auto lg:gap-5 max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:max-h-[92dvh] max-md:w-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:gap-3 max-md:overflow-y-auto max-md:rounded-b-none max-md:rounded-t-2xl max-md:p-4 max-md:pb-[max(1rem,env(safe-area-inset-bottom))]"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusRef.current?.focus();
        }}
      >
        <DialogHeader className="max-md:pr-10 lg:pr-12">
          <DialogTitle className="lg:text-xl">Pick a location on the map</DialogTitle>
          <DialogDescription className="lg:text-sm">
            Click anywhere on the map to use that point, or click a marker to copy its coordinates.
          </DialogDescription>
        </DialogHeader>
        <Suspense fallback={<LoadingSkeleton variant="map" className="h-[420px] lg:h-[clamp(280px,calc(94dvh-150px),720px)] max-md:h-[min(52svh,420px)] max-md:min-h-[260px]" />}>
          <PakistanMap
            variant="preview"
            heightClassName="h-[420px] lg:h-[clamp(280px,calc(94dvh-150px),720px)] max-md:h-[min(52svh,420px)] max-md:min-h-[260px]"
            onPreviewSelect={pickMarker}
            onMapClick={pickPoint}
          />
        </Suspense>
      </DialogContent>
    </Dialog>
  );
}
