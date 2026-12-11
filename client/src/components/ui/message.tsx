import * as React from "react";

import { cn } from "@/lib/utils";

type MessageAlign = "start" | "end";

export interface MessageProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `end` for your own messages, `start` for the peer. */
  align?: MessageAlign;
}

/**
 * A single message row: avatar slot, content column, and optional header and
 * footer. Port of the shadcn `Message` composition for this Radix setup.
 */
const Message = React.forwardRef<HTMLDivElement, MessageProps>(
  ({ className, align = "start", ...props }, ref) => (
    <div
      ref={ref}
      data-slot="message"
      data-align={align}
      className={cn(
        "group/message flex w-full min-w-0 gap-2",
        align === "end" ? "flex-row-reverse" : "flex-row",
        className
      )}
      {...props}
    />
  )
);
Message.displayName = "Message";

const MessageGroup = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="message-group"
    className={cn("flex flex-col gap-2", className)}
    {...props}
  />
));
MessageGroup.displayName = "MessageGroup";

/** Avatar slot; anchors to the bottom so it stays level with the bubble. */
const MessageAvatar = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="message-avatar"
    className={cn(
      "flex w-fit min-w-7 shrink-0 items-end justify-center self-end overflow-hidden",
      className
    )}
    {...props}
  />
));
MessageAvatar.displayName = "MessageAvatar";

const MessageContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="message-content"
    className={cn(
      "flex min-w-0 flex-1 flex-col gap-1",
      "group-data-[align=end]/message:items-end",
      className
    )}
    {...props}
  />
));
MessageContent.displayName = "MessageContent";

/** Sender name or label above the bubble. Stays start-aligned on both sides. */
const MessageHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="message-header"
    className={cn(
      "flex items-center gap-2 self-start font-mono text-[9px] uppercase tracking-[0.14em] text-faint",
      className
    )}
    {...props}
  />
));
MessageHeader.displayName = "MessageHeader";

/** Metadata or actions below the bubble; follows the message side. */
const MessageFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="message-footer"
    className={cn(
      "flex items-center gap-1.5 text-[10px] leading-none text-faint",
      "group-data-[align=end]/message:self-end",
      className
    )}
    {...props}
  />
));
MessageFooter.displayName = "MessageFooter";

export {
  Message,
  MessageGroup,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  MessageFooter,
};
