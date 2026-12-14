import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { VENUES } from "@/data/mock-complex";
import "./globals.css";

const sansFont = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-sans",
});

const monoFont = JetBrains_Mono({
  weight: ["500", "600"],
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "CanchaViva · Reservas de Fútbol, Pádel, Tenis y Vóley",
  description:
    "Reserva canchas sintéticas de fútbol 5/8/11, pádel, tenis y vóley con disponibilidad en tiempo real y mapa interactivo 2D/3D en Colombia.",
  keywords: [
    "canchas sintéticas",
    "reservar cancha fútbol",
    "pádel",
    "tenis",
    "vóley",
    "Cartago",
    "Bogotá",
    "Pereira",
  ],
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": VENUES.map((v) => ({
    "@type": "SportsActivityLocation",
    name: v.complex.name,
    description: v.tagline,
    telephone: `+${v.complex.whatsapp}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: v.complex.address,
      addressLocality: v.complex.city,
      addressRegion: v.complex.department,
      addressCountry: "CO",
    },
    sport: v.sportsSummary,
    openingHours: `Mo-Su ${String(v.complex.openHour).padStart(2, "0")}:00-${String(v.complex.closeHour).padStart(2, "0")}:00`,
  })),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0c0e11",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${sansFont.variable} ${monoFont.variable} h-full dark antialiased`}
    >
      <body className="min-h-dvh bg-[#0c0e11] text-[#f4f4f6] font-sans selection:bg-emerald-500/25 selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        {children}
      </body>
    </html>
  );
}
