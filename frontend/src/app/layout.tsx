import type { Metadata, Viewport } from "next";
import {
  Inter,
  Manrope,
  Noto_Sans_Devanagari,
  Noto_Sans_Tamil,
} from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/stores/app-provider";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "700"],
  variable: "--font-noto-tamil",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "700"],
  variable: "--font-noto-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BON VOYAGE — One Journey. Every Possibility.",
  description:
    "AI-Powered All-in-One Multimodal Travel Intelligence Platform. All Transport. All Prices. One AI.",
  manifest: "/manifest.json",
  icons: {
    icon: "/brand/favicon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#05091B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${inter.variable} ${notoTamil.variable} ${notoDevanagari.variable}`}
    >
      <body className="min-h-screen bg-aurora-bg-main text-aurora-text-primary antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
