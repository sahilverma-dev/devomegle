import { useEffect, useRef, useState } from "react";
import { Mic, RefreshCw, Settings2, Video, Volume2 } from "lucide-react";
import { toast } from "sonner";

import DeviceSelect from "@/components/device-select";
import { useMediaDevices } from "@/hooks/useMediaDevices";
import { useWebRTC } from "@/hooks";
import { supportsAudioOutputSelection } from "@/lib/media";
import { cn } from "@/lib/utils";

const OUTPUT_SELECTION_SUPPORTED = supportsAudioOutputSelection();

/**
 * Camera, microphone and speaker picker for an active call. Labels only become
 * readable once the call has permission, which is exactly when this menu is
 * visible.
 */
const DeviceMenu = ({ className }: { className?: string }) => {
  const { localStream, selectDevice, audioOutputId, setAudioOutput } =
    useWebRTC();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { cameras, microphones, speakers, refresh } = useMediaDevices(open);

  useEffect(() => {
    if (!open) return;

    const handlePointer = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const activeCameraId =
    localStream?.getVideoTracks()[0]?.getSettings().deviceId ?? "";
  const activeMicrophoneId =
    localStream?.getAudioTracks()[0]?.getSettings().deviceId ?? "";

  const cameraValue = cameras.some((d) => d.deviceId === activeCameraId)
    ? activeCameraId
    : cameras[0]?.deviceId ?? "";
  const microphoneValue = microphones.some(
    (d) => d.deviceId === activeMicrophoneId
  )
    ? activeMicrophoneId
    : microphones[0]?.deviceId ?? "";
  const speakerValue = speakers.some((d) => d.deviceId === audioOutputId)
    ? audioOutputId ?? ""
    : speakers[0]?.deviceId ?? "";

  const choose = async (kind: "audio" | "video", deviceId: string) => {
    if (!deviceId || busy) return;

    setBusy(true);
    try {
      const switched = await selectDevice(kind, deviceId);
      if (!switched) toast.error("Could not switch to that device");
    } catch {
      toast.error("That device is not available right now");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label="Camera, microphone and speaker"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-muted-foreground transition-colors hover:bg-white/[0.07] hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          open && "border-white/[0.14] bg-white/[0.08] text-foreground"
        )}
      >
        <Settings2 className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Camera, microphone and speaker"
          className={cn(
            "fixed right-3 top-[4.5rem] z-50 w-[min(18rem,calc(100vw-1.5rem))] rounded-xl border border-white/10 bg-popover p-3 shadow-float",
            "sm:absolute sm:right-0 sm:top-[calc(100%+10px)] sm:w-72"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
              devices
            </span>
            <button
              type="button"
              onClick={() => void refresh()}
              aria-label="Refresh devices"
              className="grid h-6 w-6 place-items-center rounded-md text-faint transition-colors hover:bg-white/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-3 space-y-3">
            <DeviceSelect
              label="camera"
              icon={<Video className="h-3 w-3" />}
              devices={cameras}
              value={cameraValue}
              disabled={busy}
              onChange={(deviceId) => void choose("video", deviceId)}
            />
            <DeviceSelect
              label="microphone"
              icon={<Mic className="h-3 w-3" />}
              devices={microphones}
              value={microphoneValue}
              disabled={busy}
              onChange={(deviceId) => void choose("audio", deviceId)}
            />
            <DeviceSelect
              label="speaker"
              icon={<Volume2 className="h-3 w-3" />}
              devices={speakers}
              value={speakerValue}
              disabled={busy || !OUTPUT_SELECTION_SUPPORTED}
              emptyLabel={
                OUTPUT_SELECTION_SUPPORTED
                  ? "No speaker found"
                  : "System default"
              }
              onChange={(deviceId) => setAudioOutput(deviceId)}
            />
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-faint">
            {OUTPUT_SELECTION_SUPPORTED
              ? "Changes apply right away, including the speaker used for your match."
              : "This browser cannot switch speakers. Audio plays on the system default."}
          </p>
        </div>
      )}
    </div>
  );
};

export default DeviceMenu;
