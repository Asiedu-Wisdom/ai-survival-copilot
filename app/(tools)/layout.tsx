import { ToolTabs } from "@/components/ToolTabs";
import { JourneyProvider } from "@/modules/journey/useJourney";

/** The app screens behind the landing page: home, journey, tools. They share one copy of the journey. */
export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <JourneyProvider>
      <ToolTabs />
      <main className="mx-auto max-w-3xl px-[max(1rem,env(safe-area-inset-left))] pt-5 pb-16">{children}</main>
    </JourneyProvider>
  );
}
