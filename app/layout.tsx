import type { Metadata, Viewport } from "next";
import { Anton, Geist } from "next/font/google";
import { OfflineBanner } from "@/components/pwa/OfflineBanner";
import { PwaSetup } from "@/components/pwa/PwaSetup";
import { LanguageProvider } from "@/lib/useLang";
import { THEME_COLORS, themeScript } from "@/lib/theme";
import { ThemeSync } from "@/lib/useTheme";
import { LANG_KEY } from "@/lib/i18n";
import { JOURNEY_KEY, STATE_KEY } from "@/modules/journey/local";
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
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover",
  // The <head> theme script replaces these with the colour of the chosen look.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

// Sets <html lang> from the saved choice (or the browser) before the first paint.
// The page itself is prerendered in English; LanguageProvider switches the text after loading.
const setLangScript = `try{var l=localStorage.getItem(${JSON.stringify(LANG_KEY)});if(l!=="en"&&l!=="fr")l=(navigator.language||"").toLowerCase().indexOf("fr")===0?"fr":"en";document.documentElement.lang=l}catch(e){}`;

// Marks returning visitors (signed in, or a journey saved on this device) before the first paint,
// so the landing page shows "Open dashboard" in place of "Get started" without a visible swap.
const setReturningScript = `try{var d=document.documentElement,s=/(^|; )sb-[^=]*-auth-token(\\.0)?=/.test(document.cookie);if(s)d.dataset.signedIn="1";if(s||localStorage.getItem(${JSON.stringify(JOURNEY_KEY)})||localStorage.getItem(${JSON.stringify(STATE_KEY)}))d.dataset.returning="1"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the scripts below set `lang`, the dark class and data marks before React hydrates.
    <html lang="en" className={cn("font-sans", geist.variable, anton.variable)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: setLangScript }} />
        <script dangerouslySetInnerHTML={{ __html: setReturningScript }} />
        {/* Light or dark before the first paint: the saved choice, else the device setting. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh overflow-x-clip bg-background text-foreground antialiased">
        <LanguageProvider>
          <PwaSetup />
          <ThemeSync />
          <OfflineBanner />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
