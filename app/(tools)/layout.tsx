import { ToolTabs } from "@/components/ToolTabs";
import { FeedbackProvider } from "@/components/journey/feedback";
import { JourneyProvider } from "@/modules/journey/useJourney";

/** The app screens behind the landing page: home, journey, tools. They share one copy of the journey. */
export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <JourneyProvider>
      <FeedbackProvider>
        <ToolTabs />
        <main data-area="app" className="mx-auto max-w-3xl px-[max(1rem,env(safe-area-inset-left))] pt-5 pb-16">{children}</main>
      </FeedbackProvider>
    </JourneyProvider>
  );
}
