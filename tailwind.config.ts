import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "IBM Plex Mono", "ui-monospace", "monospace"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar))",
          foreground: "hsl(var(--sidebar-foreground))",
          muted: "hsl(var(--sidebar-muted))",
          border: "hsl(var(--sidebar-border))",
          accent: "hsl(var(--sidebar-accent))",
        },
        ops: {
          950: "#0B1219",
          900: "#101820",
          800: "#121E2B",
          700: "#182532",
          600: "#202F3D",
          500: "#2B3D4D",
          400: "#3B5163",
        },
        paper: {
          50: "#F7F9F8",
          100: "#F2F4F3",
          200: "#E3E8E6",
          300: "#CDD6D2",
        },
        brand: {
          50: "#E6F4EC",
          100: "#C9E7D5",
          200: "#93CFAC",
          300: "#5CB483",
          400: "#39B879",
          500: "#2C9A63",
          600: "#24734F",
          700: "#1B5B3F",
          800: "#164630",
          900: "#103626",
        },
        signal: {
          green: "#39B879",
          amber: "#E5A23B",
          orange: "#EA762F",
          red: "#E34D4D",
          blue: "#4B9DCC",
        },
        risk: {
          verylow: "#39B879",
          low: "#8FBF4B",
          moderate: "#E5A23B",
          high: "#EA762F",
          veryhigh: "#E34D4D",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 1px)",
        sm: "calc(var(--radius) - 2px)",
        xl: "0.5rem",
        "2xl": "0.625rem",
      },
      boxShadow: {
        card: "0 1px 2px -1px rgba(0,0,0,0.35)",
        panel: "0 10px 30px -18px rgba(0,0,0,0.55)",
        float: "0 18px 44px -22px rgba(0,0,0,0.65)",
      },
      letterSpacing: {
        tech: "0.14em",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
