import * as React from "react";

import { cn } from "@/lib/utils";

type BubbleVariant = "default" | "primary";
type BubbleAlign = "start" | "end";

export interface BubbleProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Colour of the surface: dark for the peer, light for you. */
  variant?: BubbleVariant;
  align?: BubbleAlign;
}

/** The message surface. Variant styling lives here and flows to the content. */
const Bubble = React.forwardRef<HTMLDivElement, BubbleProps>(
  ({ className, variant = "default", align = "start", ...props }, ref) => (
    <div
      ref={ref}
      data-slot="bubble"
      data-variant={variant}
      data-align={align}
      className={cn(
        "group/bubble flex max-w-full min-w-0 flex-col",
        align === "end" ? "items-end self-end" : "items-start self-start",
        className
      )}
      {...props}
    />
  )
);
Bubble.displayName = "Bubble";

const BubbleContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="bubble-content"
    className={cn(
      "w-fit max-w-full whitespace-pre-wrap break-words rounded-2xl border border-transparent px-3 py-2 text-[13px] leading-relaxed",
      "group-data-[variant=default]/bubble:rounded-bl-md group-data-[variant=default]/bubble:border-white/[0.06] group-data-[variant=default]/bubble:bg-white/[0.055] group-data-[variant=default]/bubble:text-foreground",
      "group-data-[variant=primary]/bubble:rounded-br-md group-data-[variant=primary]/bubble:bg-primary group-data-[variant=primary]/bubble:text-primary-foreground",
      className
    )}
    {...props}
  />
));
BubbleContent.displayName = "BubbleContent";

export { Bubble, BubbleContent };
export type { BubbleVariant };
