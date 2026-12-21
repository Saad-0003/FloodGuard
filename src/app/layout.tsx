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
        {/* Re-map OSM land and water separately, preserving label luminance. */}
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <defs>
            <filter id="atlas-night" colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values="
                 .37 -.4225 -.5975 0 .691
                -.19 -.455  -.055  0 .805
                -.60 -.507   .327  0 .931
                 0    0      0     1 0" />
            </filter>
          </defs>
        </svg>
        <AppStoreProvider>
          <AppShell>{children}</AppShell>
        </AppStoreProvider>
      </body>
    </html>
  );
}
