"use client";

import Link from "next/link";
import { CircleSlashIcon, MapIcon, Undo2Icon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { JourneyGate, List, ProgressBar, SaveStatus, ScreenHeader } from "@/components/journey/parts";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/useLang";
import { COPY } from "@/modules/journey/journey.copy";
import { useJourney } from "@/modules/journey/useJourney";
import { documentList, type DocumentItem } from "@/modules/journey/documents";

export default function DocumentsPage() {
  const [lang] = useLang();
  const t = COPY[lang];
  const { data, setDocStatus } = useJourney();

  const Row = ({ item }: { item: DocumentItem }) => {
    const ready = item.status === "ready";
    const notNeeded = item.status === "not_needed";
    return (
      <li className="flex items-start gap-3 px-4 py-3.5">
        {!notNeeded && (
          <Checkbox
            className="mt-0.5 size-5 rounded-md"
            checked={ready}
            onCheckedChange={(c) => setDocStatus(item.id, c === true ? "ready" : "needed")}
            aria-label={`${item.label[lang]}: ${t.docs.markReady}`}
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className={cn("text-[15px] leading-snug font-medium", (ready || notNeeded) && "text-muted-foreground", ready && "line-through")}>{item.label[lang]}</p>
          <p className="text-[13px] leading-snug text-muted-foreground">
            {t.docs.usedFor}{" "}
            {item.tasks.map((task, i) => (
              <span key={task.id}>{i > 0 && ", "}<Link href={`/journey/task/${task.id}`} className="hover:text-foreground hover:underline">{task.title[lang]}</Link></span>
            ))}
          </p>
        </div>
        {!ready && (
          <button
            type="button"
            onClick={() => setDocStatus(item.id, notNeeded ? "needed" : "not_needed")}
            aria-label={`${item.label[lang]}: ${notNeeded ? t.docs.restore : t.docs.markNotNeeded}`}
            title={notNeeded ? t.docs.restore : t.docs.markNotNeeded}
            className="no-print -my-1.5 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground/70 hover:bg-muted hover:text-foreground"
          >
            {notNeeded ? <Undo2Icon aria-hidden className="size-4" /> : <CircleSlashIcon aria-hidden className="size-4" />}
          </button>
        )}
      </li>
    );
  };

  return (
    <JourneyGate>
      {(journey) => {
        const items = documentList(journey, data.docs);
        const groups: [string, DocumentItem[]][] = [
          [t.docs.needed, items.filter((d) => d.status === "needed")],
          [t.docs.ready, items.filter((d) => d.status === "ready")],
          [t.docs.notNeeded, items.filter((d) => d.status === "not_needed")],
        ];
        const counted = items.filter((d) => d.status !== "not_needed");
        const ready = counted.filter((d) => d.status === "ready").length;
        const percent = counted.length ? Math.round((ready / counted.length) * 100) : null;
        return (
          <div className="flex flex-col gap-5">
            <ScreenHeader
              back={{ href: "/home", label: t.tool.home }}
              title={t.docs.title}
              sub={<span className="flex flex-col gap-0.5"><span>{t.docs.lead}</span><span className="flex flex-wrap items-center gap-x-2">{items.length > 0 && <><span>{t.docs.count(ready, counted.length)}</span><span aria-hidden>·</span></>}<SaveStatus /></span></span>}
              actions={<Link href="/journey" className="no-print inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-medium whitespace-nowrap transition-colors hover:bg-muted/60"><MapIcon aria-hidden className="size-4 text-muted-foreground" />{t.docs.seeJourney}</Link>}
            />
            {items.length > 0 && <ProgressBar percent={percent} label={t.docs.count(ready, counted.length)} />}
            <p className="text-sm text-muted-foreground">{t.docs.sub} {t.docs.howTo}</p>
            {items.length === 0 ? (
              <p className="text-muted-foreground">{t.docs.none}</p>
            ) : (
              groups.map(([title, list]) =>
                list.length ? (
                  <section key={title} className="flex flex-col gap-2">
                    <h2 className="px-1 text-base font-semibold">{title} <span className="font-normal text-muted-foreground">{list.length}</span></h2>
                    <List>{list.map((item) => <Row key={item.id} item={item} />)}</List>
                  </section>
                ) : null,
              )
            )}
          </div>
        );
      }}
    </JourneyGate>
  );
}
