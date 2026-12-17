import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font", display: "swap" });

const description =
  "Diseño, fabricación y automatización de maquinaria industrial. Conoce nuestra envasadora de paletas en 3D, estación por estación.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: "Barragán Integrador | Maquinaria industrial y envasado",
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
    <html lang="es-MX" className={archivo.variable}>
      <body>{children}</body>
    </html>
  );
}
