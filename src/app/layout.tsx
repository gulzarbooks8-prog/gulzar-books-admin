import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: "#0A66A6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Gulzar Books Admin",
  description: "Operations, Catalog, Inventory, Finance & Library Desk for Gulzar Books",
  applicationName: "Gulzar Admin",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Gulzar Admin",
  },
  icons: {
    icon: "/gulzar-mark.png",
    shortcut: "/gulzar-mark.png",
    apple: "/gulzar-mark.png",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full text-[#141414]">
        {children}
        <PwaInstallPrompt appName="Gulzar Admin" />
      </body>
    </html>
  );
}
