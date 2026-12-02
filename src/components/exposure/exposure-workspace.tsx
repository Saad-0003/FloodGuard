"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Eraser, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Controller } from "react-hook-form";
import { DemoDataBanner } from "@/components/common/demo-data-banner";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { ExposureCard } from "@/components/exposure/exposure-card";
import { DEMO_LOCATIONS } from "@/data/locations";
import { api } from "@/lib/api";
import type { PropertyExposureRequest } from "@/lib/api/client";
import type { PropertyExposure } from "@/lib/types";

const schema = z.object({
  locationId: z.string().min(1, "Select a demo location"),
  propertyCategory: z.enum(["Residential", "Commercial", "Industrial", "Public building"]),
  buildingType: z.enum(["Detached house", "Apartment block", "Shop / office", "Warehouse", "School / hospital"]),
  floors: z.coerce.number().int().min(1).max(60),
  constructionMaterial: z.enum(["Reinforced concrete", "Brick / masonry", "Timber", "Mud / katcha"]),
  populationDensity: z.coerce.number().min(0).max(100000),
  susceptibilityScore: z.coerce.number().min(0).max(100),
  nearbyHospitals: z.coerce.number().int().min(0).max(50),
  nearbySchools: z.coerce.number().int().min(0).max(100),
});

type FormValues = z.infer<typeof schema>;

const DEFAULTS: FormValues = {
  locationId: "loc-sukkur",
  propertyCategory: "Residential",
  buildingType: "Detached house",
  floors: 2,
  constructionMaterial: "Brick / masonry",
  populationDensity: 5400,
  susceptibilityScore: 86,
  nearbyHospitals: 2,
  nearbySchools: 5,
};

export function ExposureWorkspace() {
  const searchParams = useSearchParams();
  const [result, setResult] = useState<PropertyExposure | null>(null);
  const [loading, setLoading] = useState(false);
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  useEffect(() => {
    const loc = searchParams.get("loc");
    if (!loc) return;
    const location = DEMO_LOCATIONS.find((l) => l.id === loc);
    if (location) {
      form.setValue("locationId", location.id);
      form.setValue("susceptibilityScore", location.demoSusceptibility);
      toast.info(`${location.name} loaded`, { description: "Demo susceptibility score applied." });
    }
  }, [searchParams, form]);

  async function onSubmit(values: FormValues) {
    setLoading(true);
    setResult(null);
    try {
      const exposure = await api.assessExposure(values as unknown as PropertyExposureRequest);
      setResult(exposure);
      toast.success("Demo exposure estimate ready");
    } catch {
      toast.error("Could not compute demo exposure");
    } finally {
      setLoading(false);
    }
  }

  function clear() {
    form.reset(DEFAULTS);
    setResult(null);
    toast.info("Form cleared");
  }

  const numberFields: Array<{ name: keyof FormValues; label: string; unit?: string }> = [
    { name: "floors", label: "Number of floors" },
    { name: "populationDensity", label: "Population density", unit: "people/km²" },
    { name: "susceptibilityScore", label: "Flood susceptibility score", unit: "/100" },
    { name: "nearbyHospitals", label: "Nearby hospitals", unit: "count" },
    { name: "nearbySchools", label: "Nearby schools", unit: "count" },
  ];

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Property Exposure</h1>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">DEMO ASSESSMENT</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Explore how a property profile contributes to an illustrative exposure estimate.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={clear}><Eraser className="h-4 w-4" /> Clear</Button>
          <Button variant="brand" form="exposure-form" type="submit" disabled={loading}>
            <Search className="h-4 w-4" /> {loading ? "Calculating…" : "Assess exposure"}
          </Button>
        </div>
      </div>

      <DemoDataBanner className="mb-6" message="All exposure numbers are illustrative demo calculations. Do not use them for insurance, planning or emergency decisions." />

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Building2 className="h-4 w-4 text-brand-600" /> Property profile</CardTitle>
            <CardDescription className="text-xs">Choose a demo location and describe the building.</CardDescription>
          </CardHeader>
          <CardContent>
            <form id="exposure-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Location</Label>
                <Controller control={form.control} name="locationId" render={({ field }) => (
                  <Select value={field.value} onValueChange={(value) => {
                    field.onChange(value);
                    const location = DEMO_LOCATIONS.find((l) => l.id === value);
                    if (location) form.setValue("susceptibilityScore", location.demoSusceptibility);
                  }}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DEMO_LOCATIONS.map((location) => (
                        <SelectItem key={location.id} value={location.id}>{location.name} · {location.province}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )} />
                {form.formState.errors.locationId && <p className="text-[10px] text-destructive">Select a location.</p>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Property category</Label>
                  <Controller control={form.control} name="propertyCategory" render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["Residential", "Commercial", "Industrial", "Public building"].map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )} />
                </div>
                <div className="space-y-1.5">
                  <Label>Building type</Label>
                  <Controller control={form.control} name="buildingType" render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["Detached house", "Apartment block", "Shop / office", "Warehouse", "School / hospital"].map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Construction material</Label>
                <Controller control={form.control} name="constructionMaterial" render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Reinforced concrete", "Brick / masonry", "Timber", "Mud / katcha"].map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {numberFields.map((fieldItem) => (
                  <div key={fieldItem.name} className="space-y-1.5">
                    <Label htmlFor={`exposure-${fieldItem.name}`} className="text-xs">
                      {fieldItem.label}{fieldItem.unit && <span className="ml-1 text-[10px] font-normal text-muted-foreground">({fieldItem.unit})</span>}
                    </Label>
                    <Input id={`exposure-${fieldItem.name}`} type="number" step="1" {...form.register(fieldItem.name)} />
                    {form.formState.errors[fieldItem.name] && <p className="text-[10px] text-destructive">Enter a valid value.</p>}
                  </div>
                ))}
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="xl:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Exposure result</h2>
            {result && <span className="text-[11px] text-muted-foreground">Illustrative · demo</span>}
          </div>
          {loading ? (
            <div className="space-y-4"><LoadingSkeleton variant="card" className="h-48" /><LoadingSkeleton variant="table" /></div>
          ) : result ? (
            <ExposureCard exposure={result} />
          ) : (
            <Card className="min-h-[380px]">
              <EmptyState icon={Building2} title="No exposure estimate yet" description="Complete the property profile and choose Assess exposure to preview a demo estimate." action={<Button variant="brand" form="exposure-form" type="submit">Assess exposure</Button>} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
