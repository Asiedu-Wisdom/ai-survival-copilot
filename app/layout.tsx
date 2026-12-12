import type { Metadata, Viewport } from "next";
import { Anton, Geist } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Welcome } from "@/components/Welcome";
import { BottomNav } from "@/components/pwa/BottomNav";
import { OfflineBanner } from "@/components/pwa/OfflineBanner";
import { PwaSetup } from "@/components/pwa/PwaSetup";
import { cn } from "@/lib/utils";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });
// Display face for headlines only; body text stays Geist.
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton" });

export const metadata: Metadata = {
  title: "Survival Copilot — international students in France",
  description: "Steps, deadlines and scam warnings for new international students in France, in English and French.",
  applicationName: "Survival Copilot",
  appleWebApp: { capable: true, title: "Survival Copilot", statusBarStyle: "default" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable, anton.variable)}>
      <body className="min-h-dvh overflow-x-clip bg-background text-foreground antialiased standalone:pb-[calc(4rem+env(safe-area-inset-bottom))]">
        <PwaSetup />
        <SiteHeader />
        <OfflineBanner />
        {children}
        <SiteFooter />
        <BottomNav />
        <Welcome />
      </body>
    </html>
  );
}
