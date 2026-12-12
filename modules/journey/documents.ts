// The document centre: every document the student's open steps ask for, listed once,
// with the steps that need it and its status. Pure, so it can be tested.
import type { Journey, JourneyTask } from "./engine.ts";
import type { DocStatus } from "./local.ts";
import type { Doc } from "./timeline.ts";

export interface DocumentItem {
  id: string;
  label: Doc["label"];
  status: DocStatus;
  /** Steps that use this document, in journey order. */
  tasks: JourneyTask[];
}

/**
 * Documents for every step that is not done and not marked "not applicable", in the order they are
 * first needed. A document with no saved status is "needed".
 */
export function documentList(journey: Journey, statuses: Record<string, DocStatus>): DocumentItem[] {
  const byId = new Map<string, DocumentItem>();
  for (const task of journey.tasks) {
    if (task.savedStatus === "done" || task.savedStatus === "not_applicable") continue;
    for (const doc of task.documents) {
      const item = byId.get(doc.id) ?? { id: doc.id, label: doc.label, status: statuses[doc.id] ?? "needed", tasks: [] };
      item.tasks.push(task);
      byId.set(doc.id, item);
    }
  }
  return [...byId.values()];
}
