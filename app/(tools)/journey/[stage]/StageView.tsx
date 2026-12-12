"use client";

import { JourneyGate, List, ProgressBar, SaveStatus, ScreenHeader, TaskRow } from "@/components/journey/parts";
import { useLang } from "@/lib/useLang";
import { STAGE_LABELS, type StageId } from "@/modules/journey/stages";
import { COPY } from "@/modules/journey/journey.copy";

export function StageView({ stage }: { stage: StageId }) {
  const [lang] = useLang();
  const t = COPY[lang];
  return (
    <JourneyGate>
      {(journey) => {
        const s = journey.stages.find((x) => x.id === stage);
        const label = STAGE_LABELS[stage][lang];
        return (
          <div className="flex flex-col gap-5">
            <ScreenHeader
              back={{ href: "/journey", label: t.tool.journey }}
              title={label}
              sub={<span className="flex flex-wrap items-center gap-x-2">{s && s.total > 0 && <><span>{t.journey.stageProgress(s.done, s.total)}</span><span aria-hidden>·</span></>}<SaveStatus /></span>}
            />
            {s && s.total > 0 && <ProgressBar percent={s.percent} label={`${label}: ${t.journey.stageProgress(s.done, s.total)}`} />}
            {s?.tasks.length ? <List>{s.tasks.map((task) => <TaskRow key={task.id} task={task} />)}</List> : <p className="text-muted-foreground">{t.journey.emptyStage}</p>}
          </div>
        );
      }}
    </JourneyGate>
  );
}
