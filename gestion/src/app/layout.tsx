import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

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
  title: "CanchaViva Gestión · Portal Empleado y Administrador",
  description:
    "Software independiente de gestión operativa, cancelaciones, ingresos y demanda para complejos deportivos.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0d10",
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
      <body className="min-h-dvh bg-[#0b0d10] text-[#f4f4f6] font-sans selection:bg-emerald-500/25 selection:text-white">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
