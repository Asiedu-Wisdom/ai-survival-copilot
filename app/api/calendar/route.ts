import { timelineFor } from "@/modules/journey/engine";
import { toICS } from "@/modules/journey/timeline";
import { decodeState } from "@/lib/share";

// Serves the checklist as a real .ics file with the right Content-Type.
// iPhone Safari can't save a JavaScript-generated download, but opening this URL
// shows the native "Add All to Calendar" sheet.
export function GET(req: Request) {
  const url = new URL(req.url);
  const state = decodeState(url.searchParams.get("s"));
  if (!state) return new Response("Invalid or missing checklist link.", { status: 400 });

  const only = url.searchParams.get("id");
  // Today's date sets the yearly steps (the next tax declaration).
  const today = new Date().toISOString().slice(0, 10);
  const tasks = timelineFor(state.profile, state.about, today).filter((t) => (only ? t.id === only : !state.done.includes(t.id)));
  if (!tasks.length) return new Response("Nothing to add.", { status: 404 });

  return new Response(toICS(tasks, state.lang), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${only ? `survival-copilot-${only}` : "survival-copilot-checklist"}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
