import { AppShell } from "@/components/app/AppShell";
import { FeedbackProvider } from "@/components/journey/feedback";
import { JourneyProvider } from "@/modules/journey/useJourney";

/** The app screens behind the landing page: Dashboard, journey, tools. They share one copy of the journey. */
export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <JourneyProvider>
      <FeedbackProvider>
        <AppShell>{children}</AppShell>
      </FeedbackProvider>
    </JourneyProvider>
  );
}
