import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { CitySelect } from "@/components/CitySelect";
import "./globals.css";

export const metadata: Metadata = {
  title: "Survival Copilot — international students in France",
  description: "Steps, deadlines and scam warnings for new international students in France, in English and French.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <div className="top-row">
            <Link href="/" className="brand">🧭 Survival Copilot</Link>
            <CitySelect />
          </div>
          <nav>
            <Link href="/">💬 Ask / Demander</Link>
            <Link href="/timeline">✅ Checklist</Link>
            <Link href="/scam">🛡️ Scam Checker / Vérificateur d&apos;arnaque</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>
          Practical guidance, not legal advice. Always check the official link. · Conseils pratiques, pas un avis juridique : vérifiez toujours le lien officiel.
        </footer>
      </body>
    </html>
  );
}
