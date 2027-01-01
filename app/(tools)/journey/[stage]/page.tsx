import { TEMPLATES, type StageId } from "@/modules/journey/stages";
import { StageView } from "./StageView";

// The stages any template uses (in France, from Ghana); anything else is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return [...new Set(Object.values(TEMPLATES).flatMap((t) => t.stages))].map((stage) => ({ stage }));
}

export default async function StagePage({ params }: { params: Promise<{ stage: string }> }) {
  const { stage } = await params;
  return <StageView stage={stage as StageId} />;
}
