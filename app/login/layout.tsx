import { LogoHeader } from "@/components/LogoHeader";

/** Sign-in: logo-only header, no footer. */
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LogoHeader />
      {children}
    </>
  );
}
