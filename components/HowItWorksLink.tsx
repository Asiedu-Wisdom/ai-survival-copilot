import Link from "next/link";

/** "How it works": the steps section of the landing page. (It used to open the welcome popup.) */
export function HowItWorksLink({ className, onClick, label }: { className?: string; onClick?: () => void; label: string }) {
  return <Link href="/#steps" className={className} onClick={onClick}>{label}</Link>;
}
