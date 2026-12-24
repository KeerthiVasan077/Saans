import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lung Receipt — Commute & Air-Quality Coach",
  description:
    "Check your commute air-quality dose in cigarette-equivalents with a crisp thermal Lung Receipt.",
  applicationName: "Lung Receipt",
  appleWebApp: {
    capable: true,
    title: "Lung Receipt",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#111110",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased bg-[#EEEDE8] text-[#111110] selection:bg-[#111110] selection:text-[#FAFAF7]">
        {children}
      </body>
    </html>
  );
}
