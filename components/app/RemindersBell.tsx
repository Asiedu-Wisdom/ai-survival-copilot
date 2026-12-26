"use client";

import { Popover } from "@base-ui/react/popover";
import { BellIcon } from "lucide-react";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { COPY } from "./shell.copy";

/** Bell left of the profile icon. For now it only says where reminders will appear. */
export function RemindersBell({ className }: { className?: string }) {
  const [lang] = useLang();
  const t = COPY[lang].bell;
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={t.label}
        className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-muted", className)}
      >
        <BellIcon aria-hidden className="size-5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={6} className="z-50">
          <Popover.Popup className="w-72 origin-(--transform-origin) rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Popover.Title className="text-sm font-semibold">{t.label}</Popover.Title>
            <Popover.Description className="mt-1 text-sm text-muted-foreground">{t.empty} {t.soon}</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
