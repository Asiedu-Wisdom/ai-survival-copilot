"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Popover } from "@base-ui/react/popover";
import { AlarmClockIcon, BellIcon, CalendarClockIcon, CheckCheckIcon, IdCardIcon, OctagonAlertIcon } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { shortDate, todayIso } from "@/components/journey/parts";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { badge, daysUntil, pruneRead, reminders, type Reminder } from "@/modules/journey/reminders";
import { useJourney } from "@/modules/journey/useJourney";
import { COPY } from "./shell.copy";

/** Which reminders were read, on this device (personal data: removed with the journey). */
const READ_KEY = "sc-reminders-read";

function readIds(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(READ_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function writeIds(ids: string[]) {
  try {
    if (ids.length) localStorage.setItem(READ_KEY, JSON.stringify(ids));
    else localStorage.removeItem(READ_KEY);
  } catch {}
}

/** Current reminders, which are unread, and ways to mark them read. Old read ids are dropped. */
function useReminders() {
  const { journey, data } = useJourney();
  const [read, setRead] = useState<string[] | null>(null);
  const list = useMemo(() => (journey ? reminders(journey, data.profile, todayIso()) : []), [journey, data.profile]);

  useEffect(() => setRead(readIds()), []);
  // Drop ids that no longer apply, once the journey is known (an empty list before loading isn't final).
  useEffect(() => {
    if (!journey || read === null) return;
    const kept = pruneRead(read, list);
    if (kept.length !== read.length) {
      setRead(kept);
      writeIds(kept);
    }
  }, [journey, list, read]);

  const readSet = useMemo(() => new Set(read ?? []), [read]);
  const unread = read === null ? 0 : list.filter((r) => !readSet.has(r.id)).length;
  const mark = useCallback((ids: string[]) => {
    setRead((prev) => {
      const next = Array.from(new Set([...(prev ?? []), ...ids]));
      writeIds(next);
      return next;
    });
  }, []);
  return { list, isRead: (id: string) => readSet.has(id), unread, mark };
}

const ICONS = {
  "deadline-passed": OctagonAlertIcon,
  "deadline-soon": AlarmClockIcon,
  "permit-ends": IdCardIcon,
  late: CalendarClockIcon,
  soon: CalendarClockIcon,
} as const;

function ReminderList({ list, isRead, onOpen, onMarkAll, unread }: { list: Reminder[]; isRead: (id: string) => boolean; onOpen: (r: Reminder) => void; onMarkAll: () => void; unread: number }) {
  const [lang] = useLang();
  const t = COPY[lang].bell;
  const today = todayIso();
  if (!list.length)
    return (
      <div className="flex flex-col items-center gap-1 px-4 py-8 text-center">
        <CheckCheckIcon aria-hidden className="mb-1 size-8 text-brand" />
        <p className="font-semibold">{t.empty}</p>
        <p className="text-sm text-muted-foreground">{t.emptyHint}</p>
      </div>
    );
  return (
    <div className="flex min-h-0 flex-col">
      <ul className="-mx-1 flex min-h-0 flex-col overflow-y-auto">
        {list.map((r) => {
          const Icon = ICONS[r.reason];
          const days = daysUntil(r.date, today);
          const date = shortDate(r.date, lang);
          const when = days >= 0 ? t.when(days) : "";
          const serious = r.reason === "deadline-passed" || (r.reason === "permit-ends" && days < 0);
          const title = r.reason === "permit-ends" ? t.permit : r.task?.title[lang];
          const unreadRow = !isRead(r.id);
          return (
            <li key={r.id}>
              <Link href={r.href} onClick={() => onOpen(r)} className="flex min-h-14 items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted">
                <span aria-hidden className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full", serious ? "bg-destructive/10 text-destructive" : "bg-brand/10 text-brand")}>
                  <Icon className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cn("text-sm leading-snug", unreadRow ? "font-semibold" : "font-medium")}>{title}</span>
                  <span className={cn("text-[13px] leading-snug", serious ? "text-destructive" : "text-muted-foreground")}>
                    {t.reasons[r.reason](date, when)}
                    {r.task?.status === "blocked" && ` · ${t.waiting}`}
                  </span>
                </span>
                {unreadRow && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand"><span className="sr-only">{t.unread}</span></span>}
              </Link>
            </li>
          );
        })}
      </ul>
      {unread > 0 && (
        <button type="button" onClick={onMarkAll} className="mt-1 inline-flex min-h-11 items-center gap-2 self-start rounded-lg px-3 text-sm font-medium text-brand hover:bg-muted">
          <CheckCheckIcon aria-hidden className="size-4" />{t.markAll}
        </button>
      )}
    </div>
  );
}

const triggerClass = "relative size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-muted";

function BellIconWithCount({ count }: { count: string }) {
  return (
    <>
      <BellIcon aria-hidden className="size-5" />
      {count && (
        <span aria-hidden className="absolute top-1.5 right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-bold text-white tabular-nums ring-2 ring-background">
          {count}
        </span>
      )}
    </>
  );
}

/** Bell left of the profile icon: a popover on computers, a sheet from the bottom on phones. */
export function RemindersBell() {
  const [lang] = useLang();
  const t = COPY[lang].bell;
  const { list, isRead, unread, mark } = useReminders();
  const [popover, setPopover] = useState(false);
  const [sheet, setSheet] = useState(false);
  const count = badge(unread);
  const label = t.labelCount(unread);
  const open = (r: Reminder) => {
    mark([r.id]);
    setPopover(false);
    setSheet(false);
  };
  const markAll = () => mark(list.map((r) => r.id));
  const body = <ReminderList list={list} isRead={isRead} unread={unread} onOpen={open} onMarkAll={markAll} />;

  return (
    <>
      {/* Computer */}
      <Popover.Root open={popover} onOpenChange={setPopover}>
        <Popover.Trigger aria-label={label} className={cn(triggerClass, "hidden md:inline-flex")}>
          <BellIconWithCount count={count} />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="bottom" align="end" sideOffset={6} className="z-50">
            <Popover.Popup className="flex max-h-[min(32rem,80vh)] w-96 origin-(--transform-origin) flex-col gap-1 rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
              <Popover.Title className="px-3 pt-1 pb-1 text-base font-semibold">{t.label}</Popover.Title>
              {body}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      {/* Phone */}
      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetTrigger aria-label={label} className={cn(triggerClass, "inline-flex md:hidden")}>
          <BellIconWithCount count={count} />
        </SheetTrigger>
        <SheetContent side="bottom" closeLabel={t.close} className="gap-2 px-3">
          <SheetTitle className="px-3 pt-2.5 text-lg font-semibold">{t.label}</SheetTitle>
          {body}
        </SheetContent>
      </Sheet>
    </>
  );
}
