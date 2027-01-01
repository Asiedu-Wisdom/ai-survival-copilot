import { TEMPLATES } from "@/modules/journey/stages";
import { TaskView } from "./TaskView";

// One page per task any template knows (in France, from Ghana); unknown ids are a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  const ids = new Set(Object.values(TEMPLATES).flatMap((t) => Object.keys(t.taskStage)));
  return [...ids].map((id) => ({ id }));
}

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TaskView id={id} />;
}
