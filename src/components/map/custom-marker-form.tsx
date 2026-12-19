"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MapPin, Save } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DemoDataBanner } from "@/components/common/demo-data-banner";
import { PROVINCES } from "@/data/locations";
import type { MapMarker, MarkerCategory, Province, RiskLevel } from "@/lib/types";

const RISK_LEVELS: RiskLevel[] = ["Very Low", "Low", "Moderate", "High", "Very High"];
const CATEGORIES: MarkerCategory[] = ["Focus area", "City", "Infrastructure", "Selected location", "User annotation"];

const schema = z.object({
  name: z.string().trim().min(2, "Enter a name of at least 2 characters").max(60, "Keep the name under 60 characters"),
  category: z.enum(["Focus area", "City", "Infrastructure", "Selected location", "User annotation"]),
  province: z.enum(["Sindh", "Punjab", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory"]),
  notes: z.string().max(240, "Keep notes under 240 characters").optional(),
  demoRisk: z.enum(["Very Low", "Low", "Moderate", "High", "Very High"]),
});

type FormValues = z.infer<typeof schema>;

interface CustomMarkerFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coordinates: [number, number];
  initialMarker?: MapMarker | null;
  onSave: (marker: MapMarker) => void;
}

export function CustomMarkerForm({ open, onOpenChange, coordinates, initialMarker, onSave }: CustomMarkerFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      category: "User annotation",
      province: "Sindh",
      notes: "",
      demoRisk: "Moderate",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      initialMarker
        ? {
            name: initialMarker.name,
            category: initialMarker.category,
            province: initialMarker.province as FormValues["province"],
            notes: initialMarker.notes,
            demoRisk: initialMarker.demoRisk,
          }
        : {
            name: "",
            category: "User annotation",
            province: "Sindh",
            notes: "",
            demoRisk: "Moderate",
          },
    );
  }, [open, initialMarker, form]);

  function submit(values: FormValues) {
    onSave({
      id: initialMarker?.id ?? `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: values.name,
      category: values.category,
      province: values.province as Province,
      notes: values.notes ?? "",
      demoRisk: values.demoRisk,
      latitude: initialMarker?.latitude ?? coordinates[0],
      longitude: initialMarker?.longitude ?? coordinates[1],
      createdAt: initialMarker?.createdAt ?? new Date().toISOString(),
      isCustom: true,
    });
    onOpenChange(false);
    form.reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{initialMarker ? "Edit demo marker" : "Add demo marker"}</DialogTitle>
          <DialogDescription>User-created annotations saved locally in your browser.</DialogDescription>
        </DialogHeader>

        <DemoDataBanner compact message="This annotation is your own demo note — not an official flood boundary or verified risk rating." />

        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground max-md:py-2.5">
          <MapPin className="h-3.5 w-3.5 text-muted-foreground max-md:shrink-0" />
          <span className="font-mono">
            {coordinates[0].toFixed(5)}, {coordinates[1].toFixed(5)}
          </span>
          {initialMarker && (initialMarker.latitude !== coordinates[0] || initialMarker.longitude !== coordinates[1]) && (
            <span className="ml-auto text-amber-600 max-md:ml-0">Coordinates kept from original marker</span>
          )}
        </div>

        <form onSubmit={form.handleSubmit(submit)} className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="marker-name">Name</Label>
            <Input id="marker-name" placeholder="e.g. Field observation point A" {...form.register("name")} />
            {form.formState.errors.name && <p className="text-[11px] text-destructive">{form.formState.errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3 max-[339px]:grid-cols-1">
            <div className="min-w-0 space-y-1.5">
              <Label>Category</Label>
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label>Province</Label>
              <Controller
                control={form.control}
                name="province"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PROVINCES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Demo risk level</Label>
            <Controller
              control={form.control}
              name="demoRisk"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RISK_LEVELS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="marker-notes">Notes</Label>
            <Textarea id="marker-notes" placeholder="Optional context for this demo annotation" {...form.register("notes")} />
            {form.formState.errors.notes && <p className="text-[11px] text-destructive">{form.formState.errors.notes.message}</p>}
          </div>

          <DialogFooter className="pt-2 max-md:flex-row max-md:[&>*]:min-w-0 max-md:[&>*]:flex-1 max-[339px]:flex-col-reverse">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="brand"><Save className="h-4 w-4" /> Save marker</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
