import { ToolTabs } from "@/components/ToolTabs";

/** Ask, Checklist and Scam Checker: the working tools behind the landing page. */
export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolTabs />
      <main className="mx-auto max-w-3xl px-[max(1rem,env(safe-area-inset-left))] pt-5 pb-16">{children}</main>
    </>
  );
}
