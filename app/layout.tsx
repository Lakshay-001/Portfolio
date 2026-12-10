import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { Grain } from "@/components/Grain";
import { RecIndicator } from "@/components/hud/RecIndicator";
import { SiteNav } from "@/components/SiteNav";
import { SmoothScroll } from "@/components/SmoothScroll";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  style: ["normal", "italic"],
  variable: "--font-archivo",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lakshay — Video Editor & Full-Stack Engineer | Legendarium",
  description:
    "Legendarium is the portfolio of Lakshay: reels, promos, event films and motion edits, alongside full-stack engineering work.",
};

export const viewport: Viewport = {
  themeColor: "#f1eee8",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${jetbrains.variable}`}>
      <body>
        <SmoothScroll />
        <SiteNav />
        <main>{children}</main>
        <RecIndicator />
        <Grain />
      </body>
    </html>
  );
}
