import {
  ArrowRight,
  Camera,
  MessagesSquare,
  Mic,
  Video,
} from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";

import DeviceCheck from "./device-check";
import Header from "./header";
import LobbyConnectionDiagram from "./lobby-connection-diagram";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusDot } from "@/components/ui/status-dot";
import { cn } from "@/lib/utils";

interface Props {
  onStart: () => void | Promise<void>;
  onStartText: () => void | Promise<void>;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** The chooser settles as one wave: the label, then the two rooms. */
const chooser: Variants = {
  hidden: {},
  show: { transition: { delayChildren: 0.05, staggerChildren: 0.07 } },
};

const rise: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
};

/** The intro column fades as a single block; the diagram carries its own draw. */
const intro: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.35, ease: EASE } },
};

/** Steps arrive once, lightly, so the footer never stages a queue. */
const steps: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const step: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.36, ease: EASE } },
};

/** The room cards animate themselves so the stagger adds no extra wrapper. */
const MotionCard = motion(Card);

const STEPS = [
  {
    number: "01",
    title: "Pick a room type",
    body: "Video for a face-to-face session, text when you only want words on a screen.",
  },
  {
    number: "02",
    title: "Get matched live",
    body: "We place you in the next open room. No profiles, no follower counts, no waitlist.",
  },
  {
    number: "03",
    title: "Leave whenever",
    body: "Skip to the next developer or close the room. Nothing is saved after you go.",
  },
];

const Lobby = ({ onStart, onStartText }: Props) => {
  const [view, setView] = useState<"choose" | "devices">("choose");
  const reduce = Boolean(useReducedMotion());
  const enter = reduce ? false : "hidden";

  const contentRef = useRef<HTMLDivElement>(null);
  const heightRef = useRef<number | null>(null);
  const [contentHeight, setContentHeight] = useState<number | null>(null);
  const [isResizing, setIsResizing] = useState(false);

  // The chooser and the device check are different heights. Height is pinned to
  // the measured content so `.t-resize` tweens between views instead of snapping
  // the page (transitions.dev card resize).
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const sync = () => {
      const next = content.offsetHeight;
      if (!next || next === heightRef.current) return;

      if (heightRef.current !== null && !reduce) setIsResizing(true);
      heightRef.current = next;
      setContentHeight(next);
    };

    sync();

    const observer = new ResizeObserver(sync);
    observer.observe(content);
    return () => observer.disconnect();
  }, [view, reduce]);

  return (
    <div className="relative flex min-h-dvh flex-col">

      <Header />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid mask-fade-b opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-56 left-1/2 h-[440px] w-[760px] -translate-x-1/2 rounded-full bg-signal/[0.055] blur-[140px]"
      />
      <main className="relative flex-1 overflow-hidden">

        <div className="relative mx-auto w-full max-w-6xl p-4 sm:px-6 sm:pt-8">
          <div className="grid gap-10">
            <div
              className={cn("t-resize", isResizing && "overflow-hidden")}
              style={{ height: contentHeight ?? undefined }}
              onTransitionEnd={(event) => {
                if (
                  event.target === event.currentTarget &&
                  event.propertyName === "height"
                ) {
                  setIsResizing(false);
                }
              }}
            >
              <div
                ref={contentRef}
                className={cn(
                  view === "choose" &&
                  "flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-12"
                )}
              >
              {view === "devices" ? (
                <DeviceCheck
                  onReady={onStart}
                  onBack={() => setView("choose")}
                  onUseText={onStartText}
                />
              ) : (
                <>
                  <motion.div
                    className="min-w-0 flex-1"
                    variants={intro}
                    initial={enter}
                    animate="show"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge variant="signal">
                        <StatusDot tone="live" pulse />
                        live
                      </Badge>
                      <span className="eyebrow">peer-to-peer chat</span>
                    </div>

                    <h1 className="mt-5 text-[38px] font-medium leading-[0.98] tracking-[-0.045em] sm:text-[54px]">
                      Say hello to
                      <br />
                      <span className="bg-gradient-to-b from-white to-white/50 bg-clip-text text-transparent">
                        the next developer.
                      </span>
                    </h1>

                    <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
                      One tap opens a room. A stranger joins. Talk code, trade
                      ideas, or just say hi — then move on whenever you like.
                    </p>

                    <LobbyConnectionDiagram className="mt-7" />
                  </motion.div>

                  <motion.div
                    className="w-full lg:w-[380px] lg:shrink-0"
                    variants={chooser}
                    initial={enter}
                    animate="show"
                  >
                    <motion.div
                      className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between"
                      variants={rise}
                    >
                      <h2 className="text-[17px] font-medium tracking-[-0.02em]">
                        Start Chatting
                      </h2>
                      <p className="text-[13px] text-muted-foreground">
                        Choose how you want to connect.
                      </p>
                    </motion.div>

                    <div className="mt-4 flex flex-col gap-3">
                      <MotionCard
                        variants={rise}
                        className="group relative overflow-hidden p-4 transition-colors duration-200 hover:border-white/[0.14]"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
                        />
                        <div className="flex items-start justify-between">
                          <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.05] shadow-tactile">
                            <Video className="h-4 w-4" />
                          </span>
                          <span className="font-mono text-[10px] tracking-[0.16em] text-faint">
                            01
                          </span>
                        </div>

                        <h3 className="mt-3 text-[16px] font-medium tracking-[-0.02em]">
                          Video chat room
                        </h3>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
                          Face to face with a random developer. Camera and mic stay
                          on your device.
                        </p>

                        <div className="mt-3 flex items-center gap-3 border-t border-white/[0.06] pt-3">
                          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                            <Camera className="h-3 w-3" />
                            camera
                          </span>
                          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                            <Mic className="h-3 w-3" />
                            mic
                          </span>
                          <span className="ml-auto text-[11px] text-muted-foreground">
                            required
                          </span>
                        </div>

                        <Button
                          size="default"
                          className="mt-4 w-full"
                          onClick={() => setView("devices")}
                        >
                          Start Video Chat
                          <ArrowRight className="h-4 w-4 opacity-60 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </Button>
                      </MotionCard>

                      <MotionCard
                        variants={rise}
                        className="group relative overflow-hidden p-4 transition-colors duration-200 hover:border-white/[0.14]"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
                        />
                        <div className="flex items-start justify-between">
                          <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.05] shadow-tactile">
                            <MessagesSquare className="h-4 w-4" />
                          </span>
                          <span className="font-mono text-[10px] tracking-[0.16em] text-faint">
                            02
                          </span>
                        </div>

                        <h3 className="mt-3 text-[16px] font-medium tracking-[-0.02em]">
                          Text chat room
                        </h3>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
                          A quiet room for words. No camera, no microphone, no
                          permission prompts.
                        </p>

                        <div className="mt-3 flex items-center gap-3 border-t border-white/[0.06] pt-3">
                          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                            <Camera className="h-3 w-3" />
                            camera
                          </span>
                          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                            <Mic className="h-3 w-3" />
                            mic
                          </span>
                          <span className="ml-auto text-[11px] text-muted-foreground">
                            off
                          </span>
                        </div>

                        <Button
                          size="default"
                          variant="secondary"
                          className="mt-4 w-full"
                          onClick={() => void onStartText()}
                        >
                          Start Text Chat
                          <ArrowRight className="h-4 w-4 opacity-60 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </Button>
                      </MotionCard>
                    </div>
                  </motion.div>

                </>
              )}
              </div>
            </div>
          </div>

          <motion.section
            className="mt-10 border-t border-white/[0.06] pt-7 sm:mt-12"
            variants={steps}
            initial={enter}
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
          >
            <div className="grid gap-6 sm:grid-cols-3 sm:gap-8">
              {STEPS.map((item) => (
                <motion.div
                  key={item.number}
                  className="flex gap-3"
                  variants={step}
                >
                  <span className="mt-0.5 font-mono text-[10px] leading-none tracking-[0.14em] text-signal">
                    {item.number}
                  </span>
                  <div>
                    <h2 className="text-[13px] font-medium tracking-[-0.01em]">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                      {item.body}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>
        </div>
      </main>

      <footer className="border-t border-white/[0.06] bg-black/20">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
            peer-to-peer · no recordings
          </div>
          <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
            <span>webrtc</span>
            <span className="h-2.5 w-px bg-white/10" />
            <span>v1.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Lobby;
