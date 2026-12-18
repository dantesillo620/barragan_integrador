import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--mono", display: "swap" });

const description =
  "Diseño, fabricación y automatización de maquinaria industrial en Guadalajara. Migración de máquinas FlowPack a servomotores y envasadora de paletas en 3D.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: "Barragán Integrador | Maquinaria industrial en Guadalajara",
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title: "Barragán Integrador",
    description,
    url: "/",
    siteName: site.name,
    locale: "es_MX",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#eef1f1" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${archivo.variable} ${mono.variable}`}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
