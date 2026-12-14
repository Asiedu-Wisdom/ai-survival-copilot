"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { decodeState } from "@/lib/share";
import { useJourney } from "@/modules/journey/useJourney";

// V1 address, kept so old links keep working:
//   /timeline#s=<code>       a shared checklist (the code is in the #fragment, which only the
//                            browser sees): imported, then the journey (or the task) opens.
//   /timeline?task=<id>      opens that step, or the setup questions first.
//   /timeline?edit=1         the Profile page, where answers are changed.
//   /timeline                Home, or the setup questions for a new student.
export default function TimelineRedirect() {
  const router = useRouter();
  const { loaded, data, importSaved } = useJourney();
  const done = useRef(false);

  useEffect(() => {
    if (!loaded || done.current) return;
    done.current = true;
    const params = new URLSearchParams(window.location.search);
    const task = params.get("task");
    const taskPath = task ? `/journey/task/${encodeURIComponent(task)}` : null;
    const fromLink = decodeState(new URLSearchParams(window.location.hash.slice(1)).get("s"));
    if (fromLink) {
      importSaved(fromLink);
      router.replace(taskPath ?? "/journey");
    } else if (params.get("edit") === "1") {
      router.replace(data.profile ? "/profile" : "/start");
    } else if (data.profile) {
      router.replace(taskPath ?? "/journey");
    } else {
      router.replace(task ? `/start?task=${encodeURIComponent(task)}` : "/start");
    }
  }, [loaded, data.profile, importSaved, router]);

  return <div aria-busy="true" className="min-h-[60vh]" />;
}
