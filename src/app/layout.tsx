/**
 * DESIGN DIRECTION — seed d1584d52
 * THESIS: A geospatial operations console, not a SaaS dashboard. Geography owns the frame; telemetry is dense and quiet.
 * OWN-WORLD: Graphite #101820 / navy #121E2B surfaces, hairline borders, signal green #39B879, amber/orange/red severity, IBM Plex Mono numerals.
 * STORY: An evaluator sees a believable monitoring workspace, understands demo provenance instantly, and can operate every demo workflow.
 * FIRST VIEWPORT: Dark shell, compact telemetry strip, dominant Pakistan map with floating controls, narrow analytical rail, event feed.
 * FORM: Orienteering-cartography discipline raised by the seed roll — fixed terrain language, ranked symbol legend, numbered controls; pinned operations-center world owns all color and copy.
 * FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
 */
import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { AppStoreProvider } from "@/lib/store/app-store";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], variable: "--font-mono", weight: ["400", "500", "600"], display: "swap" });

export const metadata: Metadata = {
  title: "FloodGuard AI — Geospatial Intelligence",
  description: "Demonstration frontend for a Pakistan flood susceptibility and property exposure intelligence workspace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="fg-direction-seed" content="d1584d52" />
      </head>
      <body className={`${inter.variable} ${plexMono.variable}`}>
        <AppStoreProvider>
          <AppShell>{children}</AppShell>
        </AppStoreProvider>
      </body>
    </html>
  );
}
