import { useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RotateCcw } from "lucide-react";

import { Card } from "@/components/ui/card";
import { StatusDot } from "@/components/ui/status-dot";
import { cn } from "@/lib/utils";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const W = 560;
const H = 168;
const NODE_W = 136;
const NODE_H = 84;
const NODE_Y = 42;
const LEFT_X = 16;
const RIGHT_X = W - LEFT_X - NODE_W;
const LEFT_EDGE = LEFT_X + NODE_W;
const RIGHT_EDGE = RIGHT_X;
const LINK_Y = NODE_Y + NODE_H / 2;
const CENTER_X = W / 2;
const LINK_D = `M ${LEFT_EDGE} ${LINK_Y} H ${RIGHT_EDGE}`;

const TerminalCard = ({
  x,
  fillId,
  signal = false,
}: {
  x: number;
  fillId: string;
  signal?: boolean;
}) => (
  <g>
    <rect
      x={x}
      y={NODE_Y}
      width={NODE_W}
      height={NODE_H}
      rx={12}
      fill={`url(#${fillId})`}
      stroke="hsl(0 0% 100% / 0.13)"
    />
    <rect
      x={x + 0.5}
      y={NODE_Y + 0.5}
      width={NODE_W - 1}
      height={NODE_H - 1}
      rx={11.5}
      stroke="hsl(0 0% 100% / 0.04)"
    />
    <circle
      cx={x + 28}
      cy={NODE_Y + 24}
      r={9}
      fill="hsl(0 0% 100% / 0.08)"
    />
    <circle
      cx={x + 28}
      cy={NODE_Y + 21}
      r={2.8}
      fill="hsl(0 0% 100% / 0.3)"
    />
    <path
      d={`M ${x + 21} ${NODE_Y + 31} c 1.6 -4.2 4.2 -6 7 -6 s 5.4 1.8 7 6`}
      fill="none"
      stroke="hsl(0 0% 100% / 0.26)"
      strokeWidth={1.6}
      strokeLinecap="round"
    />
    <rect
      x={x + 44}
      y={NODE_Y + 18}
      width={38}
      height={4}
      rx={2}
      fill="hsl(0 0% 100% / 0.2)"
    />
    <rect
      x={x + 44}
      y={NODE_Y + 27}
      width={22}
      height={3}
      rx={1.5}
      fill="hsl(0 0% 100% / 0.1)"
    />
    <rect
      x={x + 16}
      y={NODE_Y + 48}
      width={64}
      height={4}
      rx={2}
      fill="hsl(0 0% 100% / 0.08)"
    />
    <rect
      x={x + 16}
      y={NODE_Y + 57}
      width={44}
      height={3}
      rx={1.5}
      fill="hsl(0 0% 100% / 0.06)"
    />
    <rect
      x={x + 16}
      y={NODE_Y + 66}
      width={signal ? 34 : 28}
      height={3}
      rx={1.5}
      fill={
        signal ? "hsl(var(--signal) / 0.55)" : "hsl(0 0% 100% / 0.05)"
      }
    />
  </g>
);

interface Props {
  className?: string;
}

/**
 * Two anonymous developers meet in the middle: a room opens, the matchmaker
 * steps out, and a direct peer-to-peer link forms. The diagram is complete
 * without motion; the reveal simply shows the order of events.
 */
const LobbyConnectionDiagram = ({ className }: Props) => {
  const uid = useId();
  const reduce = Boolean(useReducedMotion());
  const [runId, setRunId] = useState(0);

  return (
    <Card className={cn("max-w-xl p-4 sm:p-5", className)}>
      <figure
        aria-labelledby={`${uid}-title`}
        aria-describedby={`${uid}-summary`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="eyebrow">connection</span>
              <StatusDot tone="live" className="h-1 w-1" />
            </div>
            <h2
              id={`${uid}-title`}
              className="mt-2 text-[15px] font-medium tracking-[-0.01em]"
            >
              Two strangers, one live link.
            </h2>
          </div>

          {!reduce && (
            <button
              type="button"
              onClick={() => setRunId((current) => current + 1)}
              aria-label="Replay the connection"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-faint transition-colors hover:bg-white/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="relative mt-2">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            aria-hidden="true"
            className="h-auto w-full overflow-visible"
          >
            <defs>
              <linearGradient
                id={`${uid}-node`}
                x1="0"
                y1={NODE_Y}
                x2="0"
                y2={NODE_Y + NODE_H}
                gradientUnits="userSpaceOnUse"
              >
                <stop
                  offset="0%"
                  stopColor="hsl(0 0% 100% / 0.08)"
                />
                <stop
                  offset="100%"
                  stopColor="hsl(0 0% 100% / 0.015)"
                />
              </linearGradient>
            </defs>

            <g stroke="hsl(0 0% 100% / 0.04)">
              <line x1={0} x2={W} y1={24} y2={24} />
              <line x1={0} x2={W} y1={LINK_Y} y2={LINK_Y} />
              <line x1={0} x2={W} y1={H - 24} y2={H - 24} />
              <line x1={CENTER_X} x2={CENTER_X} y1={0} y2={H} />
            </g>

            <line
              x1={LEFT_EDGE}
              x2={RIGHT_EDGE}
              y1={LINK_Y}
              y2={LINK_Y}
              stroke="hsl(0 0% 100% / 0.08)"
            />

            <g key={runId}>
              <motion.g
                initial={reduce ? false : { x: -16, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <TerminalCard x={LEFT_X} fillId={`${uid}-node`} />
              </motion.g>

              <motion.g
                initial={reduce ? false : { x: 16, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.05, ease: EASE }}
              >
                <TerminalCard
                  x={RIGHT_X}
                  fillId={`${uid}-node`}
                  signal
                />
              </motion.g>

              {!reduce && (
                <>
                  <motion.path
                    d={LINK_D}
                    fill="none"
                    stroke="hsl(var(--signal) / 0.6)"
                    strokeWidth={1}
                    strokeDasharray="2 6"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{
                      pathLength: 1,
                      opacity: [0, 0.7, 0.7, 0],
                    }}
                    transition={{
                      pathLength: {
                        duration: 0.55,
                        delay: 0.2,
                        ease: EASE,
                      },
                      opacity: {
                        duration: 1.4,
                        delay: 0.2,
                        times: [0, 0.25, 0.72, 1],
                        ease: EASE,
                      },
                    }}
                  />

                  <motion.g
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 1, 1, 0] }}
                    transition={{
                      duration: 1,
                      delay: 0.55,
                      times: [0, 0.2, 0.68, 1],
                      ease: EASE,
                    }}
                  >
                    <motion.circle
                      cx={CENTER_X}
                      cy={LINK_Y}
                      r={30}
                      fill="none"
                      stroke="hsl(var(--signal) / 0.28)"
                      strokeDasharray="3 7"
                      initial={{ strokeDashoffset: 0 }}
                      animate={{ strokeDashoffset: -30 }}
                      transition={{ duration: 1, ease: "linear" }}
                    />
                    <rect
                      x={CENTER_X - 28}
                      y={LINK_Y - 14}
                      width={56}
                      height={28}
                      rx={14}
                      fill="hsl(var(--card))"
                      stroke="hsl(0 0% 100% / 0.14)"
                    />
                    <circle
                      cx={CENTER_X - 12}
                      cy={LINK_Y}
                      r={3}
                      fill="hsl(var(--signal))"
                    />
                    <rect
                      x={CENTER_X - 2}
                      y={LINK_Y - 2}
                      width={18}
                      height={4}
                      rx={2}
                      fill="hsl(0 0% 100% / 0.22)"
                    />
                  </motion.g>

                  <motion.g
                    initial={{ x: 0, opacity: 0 }}
                    animate={{
                      x: CENTER_X - 14 - LEFT_EDGE,
                      opacity: [0, 1, 1, 0],
                    }}
                    transition={{
                      x: {
                        duration: 0.5,
                        delay: 0.85,
                        ease: EASE,
                      },
                      opacity: {
                        duration: 0.5,
                        delay: 0.85,
                        times: [0, 0.15, 0.75, 1],
                        ease: EASE,
                      },
                    }}
                  >
                    <circle
                      cx={LEFT_EDGE}
                      cy={LINK_Y}
                      r={2.5}
                      fill="hsl(var(--signal))"
                    />
                  </motion.g>

                  <motion.g
                    initial={{ x: 0, opacity: 0 }}
                    animate={{
                      x: -(RIGHT_EDGE - (CENTER_X + 14)),
                      opacity: [0, 1, 1, 0],
                    }}
                    transition={{
                      x: {
                        duration: 0.5,
                        delay: 0.85,
                        ease: EASE,
                      },
                      opacity: {
                        duration: 0.5,
                        delay: 0.85,
                        times: [0, 0.15, 0.75, 1],
                        ease: EASE,
                      },
                    }}
                  >
                    <circle
                      cx={RIGHT_EDGE}
                      cy={LINK_Y}
                      r={2.5}
                      fill="hsl(var(--signal))"
                    />
                  </motion.g>
                </>
              )}

              <motion.path
                d={LINK_D}
                fill="none"
                stroke="hsl(var(--signal))"
                strokeWidth={2}
                strokeLinecap="round"
                initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  duration: 0.5,
                  delay: reduce ? 0 : 1.3,
                  ease: EASE,
                }}
              />

              <motion.g
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{
                  duration: 0.3,
                  delay: reduce ? 0 : 1.7,
                }}
              >
                {!reduce && (
                  <motion.circle
                    cx={CENTER_X}
                    cy={LINK_Y}
                    r={14}
                    fill="none"
                    stroke="hsl(var(--signal) / 0.25)"
                    initial={{ opacity: 0.45 }}
                    animate={{ opacity: 0 }}
                    transition={{ duration: 0.9, delay: 1.85, ease: EASE }}
                  />
                )}
                <circle
                  cx={CENTER_X}
                  cy={LINK_Y}
                  r={8}
                  fill="none"
                  stroke="hsl(var(--signal) / 0.22)"
                />
                <circle
                  cx={CENTER_X}
                  cy={LINK_Y}
                  r={3.5}
                  fill="hsl(var(--signal))"
                />
              </motion.g>

              {!reduce && (
                <motion.g
                  initial={{ x: 0, opacity: 0 }}
                  animate={{
                    x: [0, RIGHT_EDGE - LEFT_EDGE],
                    opacity: [0, 0.7, 0.7, 0],
                  }}
                  transition={{
                    x: {
                      duration: 4.5,
                      delay: 2.4,
                      repeat: Infinity,
                      repeatDelay: 1.2,
                      ease: "linear",
                    },
                    opacity: {
                      duration: 4.5,
                      delay: 2.4,
                      repeat: Infinity,
                      repeatDelay: 1.2,
                      times: [0, 0.06, 0.94, 1],
                      ease: "linear",
                    },
                  }}
                >
                  <circle
                    cx={LEFT_EDGE}
                    cy={LINK_Y}
                    r={2}
                    fill="hsl(var(--signal))"
                  />
                </motion.g>
              )}
            </g>
          </svg>
        </div>

        <div className="mt-1 grid grid-cols-3 gap-1 border-t border-white/[0.05] pt-2.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint sm:text-[11px]">
            you
          </span>
          <span className="text-center font-mono text-[10px] uppercase tracking-[0.12em] text-signal sm:text-[11px]">
            peer-to-peer
          </span>
          <span className="text-right font-mono text-[10px] uppercase tracking-[0.12em] text-faint sm:text-[11px]">
            stranger
          </span>
        </div>

        <p
          id={`${uid}-summary`}
          className="mt-2.5 text-[11px] leading-relaxed text-faint"
        >
          The room opens, the matchmaker steps out, and the two of you connect
          directly.
        </p>
      </figure>
    </Card>
  );
};

export default LobbyConnectionDiagram;
