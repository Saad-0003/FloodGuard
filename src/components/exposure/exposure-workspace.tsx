"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Eraser, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Controller } from "react-hook-form";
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
  const [submitted, setSubmitted] = useState<FormValues | null>(null);
  const [loading, setLoading] = useState(false);
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });
  const resultHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const heading = resultHeading.current;
    if (!result || !heading || !window.matchMedia("(min-width: 1024px)").matches) return;
    heading.focus({ preventScroll: true });
    const top = heading.getBoundingClientRect().top;
    if (top < 72 || top > window.innerHeight - 160) {
      heading.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [result]);

  const profile = form.watch();
  const location = DEMO_LOCATIONS.find(item => item.id === profile.locationId);
  // Numeric inputs are strings until the form resolver runs.
  const stale = result && submitted && (Object.keys(submitted) as (keyof FormValues)[])
    .some(key => String(submitted[key]) !== String(profile[key]));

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
      setSubmitted(values);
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
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground">Property exposure</h1>
          <p className="mt-1 text-[12px] text-muted-foreground max-md:leading-snug">
            Building profile · illustrative calculation · local demo source
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:w-full max-md:grid-cols-[1.4fr_1fr] max-md:gap-2">
          <Button size="sm" className="max-md:order-first max-md:w-full max-md:px-2 lg:hidden" form="exposure-form" type="submit" disabled={loading}>
            <Search className="h-3.5 w-3.5" /> {loading ? "Calculating…" : "Assess exposure"}
          </Button>
          <Button variant="outline" size="sm" className="max-md:w-full max-md:px-2" onClick={clear}><Eraser className="h-3.5 w-3.5" /> Clear</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[clamp(358px,42%,560px)_minmax(0,1fr)] lg:items-start lg:gap-5 xl:gap-6">
        <Card className="min-w-0">
          <CardHeader className="max-md:p-3 max-md:pb-2">
            <CardTitle className="flex items-center gap-2 max-md:text-[14px]"><Building2 className="h-4 w-4 text-muted-foreground" /> Property profile</CardTitle>
            <CardDescription className="max-md:hidden">Choose a demo location and describe the building.</CardDescription>
          </CardHeader>
          <CardContent className="max-md:p-3 max-md:pt-0">
            <form id="exposure-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-md:space-y-2.5 lg:[&_input]:h-10 lg:[&_[role=combobox]]:h-10">
              <div className="space-y-1.5 max-md:space-y-1">
                <Label htmlFor="exposure-location" className="max-md:text-[12px]">Location</Label>
                <Controller control={form.control} name="locationId" render={({ field }) => (
                  <Select value={field.value} onValueChange={(value) => {
                    field.onChange(value);
                    const location = DEMO_LOCATIONS.find((l) => l.id === value);
                    if (location) form.setValue("susceptibilityScore", location.demoSusceptibility);
                  }}>
                    <SelectTrigger id="exposure-location" className="max-md:h-auto max-md:min-h-11 max-md:gap-2 max-md:text-left max-md:[&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DEMO_LOCATIONS.map((location) => (
                        <SelectItem key={location.id} value={location.id}>{location.name} · {location.province}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )} />
                {form.formState.errors.locationId && <p className="text-[10px] lg:text-xs text-destructive">Select a location.</p>}
              </div>

              <h3 className="hidden border-t pt-4 text-base font-semibold lg:block">Building details</h3>
              <div className="grid grid-cols-1 gap-x-3 gap-y-4 max-md:gap-x-2.5 max-md:gap-y-3 sm:grid-cols-2 sm:gap-3.5 md:gap-4">
                <div className="min-w-0 space-y-1.5 max-md:space-y-1">
                  <Label htmlFor="exposure-property-category" className="max-md:text-[12px]">Property category</Label>
                  <Controller control={form.control} name="propertyCategory" render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="exposure-property-category" className="max-md:h-auto max-md:min-h-11 max-md:gap-2 max-md:text-left max-md:[&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["Residential", "Commercial", "Industrial", "Public building"].map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )} />
                </div>
                <div className="min-w-0 space-y-1.5 max-md:space-y-1">
                  <Label htmlFor="exposure-building-type" className="max-md:text-[12px]">Building type</Label>
                  <Controller control={form.control} name="buildingType" render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="exposure-building-type" className="max-md:h-auto max-md:min-h-11 max-md:gap-2 max-md:text-left max-md:[&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["Detached house", "Apartment block", "Shop / office", "Warehouse", "School / hospital"].map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )} />
                </div>
              </div>

              <div className="space-y-1.5 max-md:space-y-1">
                <Label htmlFor="exposure-construction-material" className="max-md:text-[12px]">Construction material</Label>
                <Controller control={form.control} name="constructionMaterial" render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="exposure-construction-material" className="max-md:h-auto max-md:min-h-11 max-md:gap-2 max-md:text-left max-md:[&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Reinforced concrete", "Brick / masonry", "Timber", "Mud / katcha"].map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )} />
              </div>

              <h3 className="hidden border-t pt-4 text-base font-semibold lg:block">Scenario inputs</h3>
              <div className="grid grid-cols-2 gap-x-3 gap-y-4 max-[339px]:grid-cols-1 max-md:gap-x-2.5 max-md:gap-y-3 sm:grid-cols-2 sm:gap-3.5 md:gap-4">
                {numberFields.map((fieldItem) => (
                  <div
                    key={fieldItem.name}
                    className={`flex min-w-0 flex-col space-y-1.5 max-md:space-y-1${fieldItem.name === "susceptibilityScore" ? " max-md:col-span-2 max-[339px]:col-span-1 lg:col-span-2" : ""}`}
                  >
                    <Label htmlFor={`exposure-${fieldItem.name}`} className="flex-1 text-xs leading-5 lg:text-sm">
                      {fieldItem.label}{fieldItem.unit && <span className="ml-1 text-[10px] lg:text-xs font-normal text-muted-foreground">({fieldItem.unit})</span>}
                    </Label>
                    <Input id={`exposure-${fieldItem.name}`} type="number" step="1" {...form.register(fieldItem.name)} />
                    {form.formState.errors[fieldItem.name] && <p className="text-[10px] lg:text-xs text-destructive">Enter a valid value.</p>}
                    {fieldItem.name === "susceptibilityScore" && (
                      <p className="text-[10px] lg:text-xs leading-relaxed text-muted-foreground max-md:leading-snug">
                        Illustrative scenario input — not produced by the flood model.
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <Button type="submit" size="lg" className="hidden w-full lg:flex" disabled={loading}>
                <Search /> {loading ? "Calculating…" : stale ? "Update estimate" : "Assess exposure"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="min-w-0 lg:sticky lg:top-20">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 max-md:mb-2">
            <h2 ref={resultHeading} tabIndex={-1} className="fg-section-title"><span className={!result && !loading ? "lg:hidden" : undefined}>Exposure result</span>{!result && !loading && <span className="hidden lg:inline">Assessment preview</span>}</h2>
            {result && <span className="text-[11px] lg:text-xs text-muted-foreground">Illustrative · demo</span>}
          </div>
          {stale && <p role="status" className="mb-4 hidden rounded-lg bg-primary/10 p-3 text-sm lg:block lg:motion-safe:animate-soft-in">
            These results reflect your previous inputs. Update the estimate to include your changes.
          </p>}
          {loading ? (
            <div className="space-y-4"><LoadingSkeleton variant="card" className="h-48" /><LoadingSkeleton variant="table" /></div>
          ) : result ? (
            <ExposureCard exposure={result} />
          ) : (
            <>
            <Card className="hidden lg:block">
              <div className="border-b p-5 xl:p-6">
                <p className="flex items-center gap-2 text-lg font-semibold tracking-tight"><MapPin size={18} className="text-primary" />{location?.name} · {location?.province}</p>
                <p className="mt-2 text-sm text-muted-foreground">{profile.propertyCategory} · {profile.buildingType}</p>
              </div>
              <dl className="divide-y px-5 text-sm xl:px-6">
                {[
                  ["Construction", profile.constructionMaterial],
                  ["Floors", profile.floors],
                  ["Input susceptibility", profile.susceptibilityScore],
                  ["People per km²", profile.populationDensity],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-3.5">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="text-right font-medium tabular-nums">{String(value) || "—"}</dd>
                  </div>
                ))}
              </dl>
              <p className="border-t p-5 text-sm leading-relaxed text-muted-foreground xl:p-6">
                Assess this property to see its exposure classification and illustrative estimates of buildings and people exposed.
              </p>
            </Card>
            <Card className="min-h-[380px] max-md:min-h-[150px] lg:hidden">
              <EmptyState icon={Building2} title="No exposure estimate yet" description="Complete the property profile and choose Assess exposure to preview a demo estimate." action={<Button variant="outline" form="exposure-form" type="submit">Assess exposure</Button>} />
            </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
