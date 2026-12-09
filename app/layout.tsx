import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import { CitySelect } from "@/components/CitySelect";
import { cn } from "@/lib/utils";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Survival Copilot — international students in France",
  description: "Steps, deadlines and scam warnings for new international students in France, in English and French.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const NAV = [
  { href: "/", label: "💬 Ask / Demander" },
  { href: "/timeline", label: "✅ Checklist" },
  { href: "/scam", label: "🛡️ Scam Checker / Vérificateur d'arnaque" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable)}>
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
          <div className="mx-auto flex max-w-3xl flex-col gap-2 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <Link href="/" className="font-semibold tracking-tight">🧭 Survival Copilot</Link>
              <CitySelect />
            </div>
            <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="hover:text-foreground">{n.label}</Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 pt-5 pb-10">{children}</main>
        <footer className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">
          Practical guidance, not legal advice. Always check the official link. · Conseils pratiques, pas un avis juridique : vérifiez toujours le lien officiel.
        </footer>
      </body>
    </html>
  );
}
