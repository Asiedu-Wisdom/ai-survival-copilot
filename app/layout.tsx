import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Survival Copilot — international students in France",
  description: "Steps, deadlines and scam warnings for new international students in France, in English and French.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <Link href="/" className="brand">🧭 Survival Copilot</Link>
          <nav>
            <Link href="/">Ask / Demander</Link>
            <Link href="/timeline">My checklist / Ma checklist</Link>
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
