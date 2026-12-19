/**
 * DESIGN DIRECTION — Night Survey
 * THESIS: A calm geospatial map room, not a terminal console. Geography owns the frame; chrome recedes.
 * OWN-WORLD: Layered graphite surfaces, 1px hairlines, one water-blue signal, Geist UI with tabular figures, risk colour reserved for risk meaning.
 * STORY: An evaluator sees a credible flood-intelligence product, understands demo provenance immediately, and can operate every workflow.
 * FIRST VIEWPORT: Compact header, four-cell KPI strip, then the Pakistan map at 65–75vh with a narrow analytics rail.
 * FORM: A modern survey office after dark — precise cartography, quiet instrumentation, soft depth, no glow.
 * FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
 */
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { AppStoreProvider } from "@/lib/store/app-store";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  title: "FloodGuard AI — Flood intelligence for Pakistan",
  description: "Demonstration frontend for a Pakistan flood susceptibility and property exposure intelligence workspace.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeScript = `(function(){try{var raw=localStorage.getItem('floodguard.theme.v1');var t=raw?raw.replace(/"/g,''):'dark';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="dark light" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${geist.variable} ${geistMono.variable}`}>
        <div
          aria-hidden
          className="hidden"
          dangerouslySetInnerHTML={{
            __html: `<!--
THESIS: A calm geospatial map room, not a terminal console. Geography owns the frame; chrome recedes.
OWN-WORLD: Layered graphite surfaces, 1px hairlines, one water-blue signal, Geist UI with tabular figures, risk colour reserved for risk meaning.
STORY: An evaluator sees a credible flood-intelligence product, understands demo provenance immediately, and can operate every workflow.
FIRST VIEWPORT: Compact header, four-cell KPI strip, then the Pakistan map at 65-75vh with a narrow analytics rail.
FORM: A modern survey office after dark - precise cartography, quiet instrumentation, soft depth, no glow.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
-->`,
          }}
        />
        <AppStoreProvider>
          <AppShell>{children}</AppShell>
        </AppStoreProvider>
      </body>
    </html>
  );
}
