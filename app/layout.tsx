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
  title: "VayuReceipt — Cheapest Breath & Lung Coach",
  description:
    "Live commute air-quality coach, cigarette-equivalent thermal Lung Receipts, Life Expectancy Gained tracker, and downloadable weekly/monthly health reports.",
  applicationName: "VayuReceipt",
  appleWebApp: {
    capable: true,
    title: "VayuReceipt",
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
