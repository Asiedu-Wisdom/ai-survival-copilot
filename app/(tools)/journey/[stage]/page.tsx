import { IN_FRANCE_V1, type StageId } from "@/modules/journey/stages";
import { StageView } from "./StageView";

// Only the stages the current template uses; anything else is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return IN_FRANCE_V1.stages.map((stage) => ({ stage }));
}

export default async function StagePage({ params }: { params: Promise<{ stage: string }> }) {
  const { stage } = await params;
  return <StageView stage={stage as StageId} />;
}
