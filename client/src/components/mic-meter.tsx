import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const SEGMENTS = 24;

/**
 * Reads the live microphone amplitude with a Web Audio analyser. The state
 * lives inside this small component so the 60fps updates never re-render the
 * whole device check.
 */
const useAudioLevel = (stream: MediaStream | null, active: boolean) => {
  const [level, setLevel] = useState(0);
  const levelRef = useRef(0);

  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    if (!track || typeof AudioContext === "undefined") {
      setLevel(0);
      return;
    }

    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.7;

    const source = context.createMediaStreamSource(new MediaStream([track]));
    source.connect(analyser);

    if (context.state === "suspended") {
      void context.resume().catch(() => undefined);
    }

    const samples = new Uint8Array(analyser.fftSize);
    let frame = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;

      analyser.getByteTimeDomainData(samples);

      let sum = 0;
      for (let index = 0; index < samples.length; index += 1) {
        const deviation = (samples[index] - 128) / 128;
        sum += deviation * deviation;
      }

      const rms = Math.sqrt(sum / samples.length);
      const next = Math.min(1, rms * 5.5);
      const smoothed = next > levelRef.current ? next : levelRef.current * 0.82;

      levelRef.current = smoothed;
      setLevel((current) =>
        Math.abs(current - smoothed) < 0.01 ? current : smoothed
      );

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      source.disconnect();
      void context.close().catch(() => undefined);
    };
  }, [stream]);

  return active ? level : 0;
};

interface MicMeterProps {
  stream: MediaStream | null;
  active: boolean;
  className?: string;
}

const MicMeter = ({ stream, active, className }: MicMeterProps) => {
  const level = useAudioLevel(stream, active);
  const lit = Math.round(level * SEGMENTS);

  return (
    <div
      aria-hidden="true"
      className={cn("flex items-center gap-[2px]", className)}
    >
      {Array.from({ length: SEGMENTS }).map((_, index) => {
        const on = index < lit;
        return (
          <span
            key={index}
            className={cn(
              "h-3 w-[3px] rounded-[1px] transition-[background-color,opacity] duration-75",
              on
                ? index > SEGMENTS * 0.82
                  ? "bg-danger"
                  : "bg-signal"
                : "bg-white/12"
            )}
          />
        );
      })}
    </div>
  );
};

export { MicMeter };
export default MicMeter;
