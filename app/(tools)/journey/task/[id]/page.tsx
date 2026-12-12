import { IN_FRANCE_V1 } from "@/modules/journey/stages";
import { TaskView } from "./TaskView";

// One page per task the template knows; unknown ids are a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(IN_FRANCE_V1.taskStage).map((id) => ({ id }));
}

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TaskView id={id} />;
}
