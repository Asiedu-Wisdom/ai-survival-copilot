import { LogoHeader } from "@/components/LogoHeader";

/** Account: logo-only header, no footer. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LogoHeader />
      {children}
    </>
  );
}
