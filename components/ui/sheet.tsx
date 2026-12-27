"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { XIcon } from "lucide-react"
import { cn } from "@/lib/utils"

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetContent({
  className,
  children,
  side = "right",
  closeLabel = "Close menu",
  ...props
}: SheetPrimitive.Popup.Props & { side?: "right" | "left" | "bottom"; closeLabel?: string }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Backdrop
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0"
      />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-background p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-foreground shadow-xl outline-none transition-transform duration-300 ease-out motion-reduce:transition-none",
          side === "bottom"
            ? "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-3xl border-t border-border pt-5 data-ending-style:translate-y-full data-starting-style:translate-y-full"
            : "inset-y-0 w-[85vw] max-w-sm pt-[max(1.5rem,env(safe-area-inset-top))]",
          side === "right" && "right-0 border-l border-border data-ending-style:translate-x-full data-starting-style:translate-x-full",
          side === "left" && "left-0 border-r border-border data-ending-style:-translate-x-full data-starting-style:-translate-x-full",
          className
        )}
        {...props}
      >
        {children}
        <SheetPrimitive.Close
          className={cn("absolute right-3 inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground", side === "bottom" ? "top-3" : "top-[max(1rem,env(safe-area-inset-top))]")}
          aria-label={closeLabel}
        >
          <XIcon className="size-5" />
        </SheetPrimitive.Close>
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  )
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("font-heading text-base font-medium", className)}
      {...props}
    />
  )
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetTitle }
