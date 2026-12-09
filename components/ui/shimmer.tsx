import * as React from "react"
import { cn } from "@/lib/utils"

// Local component (not in the shadcn registry): text with a moving highlight,
// used for "working…" states. Respects prefers-reduced-motion.
function Shimmer({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="shimmer" className={cn("shimmer-text", className)} {...props} />
}

export { Shimmer }
