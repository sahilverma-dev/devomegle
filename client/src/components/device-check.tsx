import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CameraOff,
  Headphones,
  Mic,
  MicOff,
  RefreshCw,
  ShieldCheck,
  Video,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";

import DeviceSelect from "@/components/device-select";
import LobbyConnectionDiagram from "@/components/lobby-connection-diagram";
import MicMeter from "@/components/mic-meter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { StatusDot } from "@/components/ui/status-dot";
import { useMediaDevices } from "@/hooks/useMediaDevices";
import { useWebRTC } from "@/hooks";
import {
  applyAudioOutput,
  describeMediaError,
  supportsAudioOutputSelection,
} from "@/lib/media";
import { cn } from "@/lib/utils";

const AUDIO_OUTPUT_SUPPORTED = supportsAudioOutputSelection();

/** Two soft sine beeps so the user can hear which speaker is selected. */
const buildChimeDataUrl = () => {
  const sampleRate = 44100;
  const duration = 0.42;
  const totalFrames = Math.floor(sampleRate * duration);
  const buffer = new ArrayBuffer(44 + totalFrames * 2);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + totalFrames * 2, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, totalFrames * 2, true);

  const tones = [
    { start: 0.02, end: 0.16, frequency: 660 },
    { start: 0.2, end: 0.34, frequency: 880 },
  ];

  for (let frame = 0; frame < totalFrames; frame += 1) {
    const time = frame / sampleRate;
    let sample = 0;

    for (const tone of tones) {
      if (time < tone.start || time > tone.end) continue;
      const local = (time - tone.start) / (tone.end - tone.start);
      const envelope = Math.sin(Math.PI * local);
      sample +=
        Math.sin(2 * Math.PI * tone.frequency * (time - tone.start)) *
        envelope *
        0.28;
    }

    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + frame * 2, clamped * 0x7fff, true);
  }

  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
};

interface Props {
  onReady: () => void | Promise<void>;
  onBack: () => void;
  onUseText: () => void | Promise<void>;
}

const DeviceCheck = ({ onReady, onBack, onUseText }: Props) => {
  const {
    localStream,
    prepareMedia,
    stopMedia,
    selectDevice,
    toggleLocalMic,
    toggleLocalVideo,
    isLocalMicActive,
    isLocalVideoActive,
    audioOutputId,
    setAudioOutput,
  } = useWebRTC();

  const { cameras, microphones, speakers, refresh } = useMediaDevices(true);
  const previewRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const keepStreamRef = useRef(false);
  const leavingRef = useRef(false);
  const mountedRef = useRef(true);

  const [requesting, setRequesting] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [switching, setSwitching] = useState(false);
  const [starting, setStarting] = useState(false);
  const [playingTest, setPlayingTest] = useState(false);
  const [chimeUrl, setChimeUrl] = useState<string | null>(null);

  const hasLiveTracks =
    localStream?.getTracks().some((track) => track.readyState === "live") ??
    false;
  const ready = hasLiveTracks && !requesting && !errorMessage;

  // Capture once per visit. The provider de-duplicates the in-flight request so
  // StrictMode's double mount does not open two camera tracks.
  useEffect(() => {
    if (leavingRef.current) return;

    if (hasLiveTracks) {
      setRequesting(false);
      setErrorMessage(null);
      return;
    }

    let cancelled = false;
    setRequesting(true);
    setErrorMessage(null);

    prepareMedia("video")
      .then(() => {
        if (!cancelled) setRequesting(false);
      })
      .catch((error) => {
        if (cancelled) return;
        setRequesting(false);
        setErrorMessage(describeMediaError(error));
      });

    return () => {
      cancelled = true;
    };
  }, [hasLiveTracks, prepareMedia, retryKey]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (!keepStreamRef.current) stopMedia();
    };
  }, [stopMedia]);

  useEffect(() => {
    if (previewRef.current) previewRef.current.srcObject = localStream;
  }, [localStream]);

  // Labels appear only after permission, so re-list once the stream is live.
  useEffect(() => {
    if (localStream) void refresh();
  }, [localStream, refresh]);

  useEffect(() => {
    const url = buildChimeDataUrl();
    setChimeUrl(url);
    return () => URL.revokeObjectURL(url);
  }, []);

  const pickInput = useCallback(
    async (kind: "audio" | "video", deviceId: string) => {
      if (!deviceId || switching) return;

      setSwitching(true);
      try {
        const switched = await selectDevice(kind, deviceId);
        if (!switched) toast.error("Could not switch to that device");
      } catch {
        toast.error("That device is not available right now");
      } finally {
        setSwitching(false);
      }
    },
    [selectDevice, switching]
  );

  const playTestSound = useCallback(
    async (sinkId: string | null = audioOutputId) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (sinkId) await applyAudioOutput(audio, sinkId);

      audio.currentTime = 0;
      try {
        await audio.play();
        setPlayingTest(true);
      } catch {
        toast.error("Could not play the test sound");
      }
    },
    [audioOutputId]
  );

  const pickOutput = useCallback(
    (deviceId: string) => {
      if (!deviceId) return;
      setAudioOutput(deviceId);
      if (AUDIO_OUTPUT_SUPPORTED) void playTestSound(deviceId);
    },
    [playTestSound, setAudioOutput]
  );

  const handleBack = () => {
    leavingRef.current = true;
    stopMedia();
    onBack();
  };

  const handleUseText = async () => {
    leavingRef.current = true;
    stopMedia();
    try {
      await onUseText();
    } catch {
      // The lobby owns any error copy for starting a text room.
    }
  };

  const handleStart = async () => {
    if (!ready || starting) return;

    leavingRef.current = true;
    keepStreamRef.current = true;
    setStarting(true);
    try {
      await onReady();
    } finally {
      if (mountedRef.current) {
        keepStreamRef.current = false;
        leavingRef.current = false;
        setStarting(false);
      }
    }
  };

  const activeVideoId =
    localStream?.getVideoTracks()[0]?.getSettings().deviceId ?? "";
  const activeAudioId =
    localStream?.getAudioTracks()[0]?.getSettings().deviceId ?? "";

  const cameraValue = cameras.some((device) => device.deviceId === activeVideoId)
    ? activeVideoId
    : cameras[0]?.deviceId ?? "";
  const microphoneValue = microphones.some(
    (device) => device.deviceId === activeAudioId
  )
    ? activeAudioId
    : microphones[0]?.deviceId ?? "";
  const speakerValue = speakers.some(
    (device) => device.deviceId === audioOutputId
  )
    ? audioOutputId ?? ""
    : speakers[0]?.deviceId ?? "";

  const devicesDisabled = !ready || switching;

  return (
    <div className="animate-fade-up" data-testid="device-check">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleBack}
          data-testid="device-check-back"
          className="group inline-flex items-center gap-1.5 rounded-md py-1 pr-2 font-mono text-[10px] uppercase tracking-[0.14em] text-faint transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60"
        >
          <ArrowLeft className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" />
          back to lobby
        </button>

        <Badge variant="signal">
          <Video className="h-3 w-3" />
          device check
        </Badge>
      </div>

      <div className="mt-5 flex flex-col gap-6 lg:mt-6 lg:flex-row lg:items-start lg:gap-10">
        <div className="min-w-0 flex-1">
          <div className="max-w-2xl">
            <h1 className="text-[30px] font-medium leading-[1.02] tracking-[-0.04em] sm:text-[40px]">
              Look and sound right
              <br />
              <span className="bg-gradient-to-b from-white to-white/50 bg-clip-text text-transparent">
                before you go live.
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
              Move your head, say a line, and pick the speaker you want to hear
              from. Nothing is recorded, and no room opens until you press find a
              match.
            </p>
          </div>

          <div className="mt-6 grid gap-2 sm:max-w-xl sm:grid-cols-2">
            <div className="flex gap-2.5 rounded-xl border border-white/[0.06] bg-black/30 p-3">
              <Headphones className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Headphones avoid echo by keeping the test sound out of your
                microphone.
              </p>
            </div>
            <div className="flex gap-2.5 rounded-xl border border-white/[0.06] bg-black/30 p-3">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Camera and microphone stay on this device. Nothing is recorded.
              </p>
            </div>
          </div>

          <LobbyConnectionDiagram className="mt-7 hidden lg:block" />
        </div>

        <div className="w-full lg:w-[400px] lg:shrink-0">
          <Card className="overflow-hidden">
            <div
              className={cn(
                "t-skel relative aspect-video overflow-hidden bg-[#050506]",
                ready && "is-revealed"
              )}
            >
            <div className="t-skel-content absolute inset-0">
              <video
                ref={previewRef}
                autoPlay
                muted
                playsInline
                aria-label="Camera preview"
                className="absolute inset-0 h-full w-full -scale-x-100 object-cover"
              />

              <div className="absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-3">
                <div className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-black/50 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/80 backdrop-blur-md">
                  <StatusDot
                    tone={errorMessage ? "danger" : requesting ? "pending" : "live"}
                    pulse={requesting}
                    className="h-1 w-1"
                  />
                  {errorMessage ? "blocked" : requesting ? "permission" : "preview"}
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="iconSm"
                    variant={isLocalMicActive ? "secondary" : "destructiveSoft"}
                    className={cn(
                      "backdrop-blur-md",
                      isLocalMicActive ? "bg-black/50" : "bg-black/55"
                    )}
                    aria-label={
                      isLocalMicActive ? "Mute microphone" : "Unmute microphone"
                    }
                    aria-pressed={isLocalMicActive}
                    disabled={!ready}
                    onClick={toggleLocalMic}
                  >
                    <span
                      className="t-icon-swap"
                      data-state={isLocalMicActive ? "a" : "b"}
                      aria-hidden="true"
                    >
                      <span className="t-icon" data-icon="a">
                        <Mic className="h-4 w-4" />
                      </span>
                      <span className="t-icon" data-icon="b">
                        <MicOff className="h-4 w-4" />
                      </span>
                    </span>
                  </Button>
                  <Button
                    type="button"
                    size="iconSm"
                    variant={isLocalVideoActive ? "secondary" : "destructiveSoft"}
                    className={cn(
                      "backdrop-blur-md",
                      isLocalVideoActive ? "bg-black/50" : "bg-black/55"
                    )}
                    aria-label={
                      isLocalVideoActive ? "Turn camera off" : "Turn camera on"
                    }
                    aria-pressed={isLocalVideoActive}
                    disabled={!ready}
                    onClick={toggleLocalVideo}
                  >
                    <span
                      className="t-icon-swap"
                      data-state={isLocalVideoActive ? "a" : "b"}
                      aria-hidden="true"
                    >
                      <span className="t-icon" data-icon="a">
                        <Camera className="h-4 w-4" />
                      </span>
                      <span className="t-icon" data-icon="b">
                        <CameraOff className="h-4 w-4" />
                      </span>
                    </span>
                  </Button>
                </div>
              </div>

              {ready && !isLocalVideoActive && (
                <div className="absolute inset-0 grid place-items-center bg-[#08090a]">
                  <div className="flex flex-col items-center gap-2">
                    <CameraOff className="h-6 w-6 text-white/40" />
                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-faint">
                      camera off
                    </p>
                  </div>
                </div>
              )}

              {!errorMessage && (
                <div className="absolute inset-x-0 bottom-0 z-[5] flex items-end justify-between gap-3 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                      {isLocalMicActive ? "input" : "mic off"}
                    </span>
                    <MicMeter
                      stream={localStream}
                      active={ready && isLocalMicActive}
                    />
                  </div>
                  <span className="hidden font-mono text-[9px] uppercase tracking-[0.14em] text-white/40 sm:block">
                    {isLocalMicActive ? "say something" : "unmute to test"}
                  </span>
                </div>
              )}
            </div>

            <div
              className="t-skel-skeleton pointer-events-none absolute inset-0 overflow-hidden bg-[#08090b]"
              aria-hidden={ready || Boolean(errorMessage)}
            >
              <div className="is-pulsing absolute inset-0">
                <div className="absolute left-3 top-3 h-5 w-20 rounded-md bg-white/[0.06]" />
                <div className="absolute bottom-3 left-3 h-3 w-28 rounded-full bg-white/[0.06]" />
              </div>
              <div className="absolute inset-0 grid place-items-center px-6 text-center">
                <div className="flex max-w-xs flex-col items-center gap-3">
                  <Spinner className="h-5 w-5" label="Waiting for permission" />
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    Allow camera and microphone access to see yourself here.
                  </p>
                </div>
              </div>
            </div>

            {errorMessage && (
              <div className="absolute inset-0 z-20 grid place-items-center bg-[#060607]/95 p-6 text-center backdrop-blur-sm">
                <div className="flex flex-col items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-danger/25 bg-danger/10">
                    <AlertTriangle className="h-4 w-4 text-danger" />
                  </span>
                  <p
                    role="alert"
                    aria-live="polite"
                    className="max-w-sm text-[13px] leading-relaxed text-muted-foreground"
                  >
                    {errorMessage}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setRetryKey((current) => current + 1)}
                    >
                      Try again
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleUseText()}
                    >
                      Use text chat
                    </Button>
                  </div>
                </div>
              </div>
            )}
            </div>

            <div className="flex flex-col border-t border-white/[0.06] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="eyebrow">devices</span>
                <button
                  type="button"
                  onClick={() => void refresh()}
                  aria-label="Refresh devices"
                  className="grid h-6 w-6 place-items-center rounded-md text-faint transition-colors hover:bg-white/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
              </div>

              <div className="mt-3 grid gap-3">
                <DeviceSelect
                  label="camera"
                  icon={<Camera className="h-3 w-3" />}
                  devices={cameras}
                  value={cameraValue}
                  disabled={devicesDisabled}
                  onChange={(deviceId) => void pickInput("video", deviceId)}
                />
                <DeviceSelect
                  label="microphone"
                  icon={<Mic className="h-3 w-3" />}
                  devices={microphones}
                  value={microphoneValue}
                  disabled={devicesDisabled}
                  onChange={(deviceId) => void pickInput("audio", deviceId)}
                />
                <DeviceSelect
                  label="speaker"
                  icon={<Volume2 className="h-3 w-3" />}
                  devices={speakers}
                  value={speakerValue}
                  disabled={devicesDisabled || !AUDIO_OUTPUT_SUPPORTED}
                  emptyLabel={
                    AUDIO_OUTPUT_SUPPORTED
                      ? "No speaker found"
                      : "Use system default"
                  }
                  onChange={pickOutput}
                />
              </div>

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!chimeUrl || playingTest || !ready}
                onClick={() => void playTestSound()}
                className="mt-3 w-full"
              >
                <Volume2 className="h-3.5 w-3.5" />
                {playingTest ? "Playing test sound..." : "Play test sound"}
              </Button>

              {!AUDIO_OUTPUT_SUPPORTED && (
                <p className="mt-2.5 text-[11px] leading-relaxed text-faint">
                  This browser cannot switch speakers from the page. Audio will
                  play on your system default output.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-3 border-t border-white/[0.06] p-4 sm:p-5">
              <p className="text-[11px] leading-relaxed text-faint">
                You can switch devices again inside the call.
              </p>
              <Button
                size="lg"
                data-testid="find-match"
                disabled={!ready || starting}
                onClick={() => void handleStart()}
                className="group w-full"
              >
                {starting ? (
                  <Spinner className="h-4 w-4" label="Opening a room" />
                ) : null}
                Find a match
                <ArrowRight
                  className={cn(
                    "h-4 w-4 opacity-60 transition-transform duration-200",
                    ready && "group-hover:translate-x-0.5"
                  )}
                />
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={chimeUrl ?? undefined}
        onEnded={() => setPlayingTest(false)}
        onPause={() => setPlayingTest(false)}
        className="hidden"
      />
    </div>
  );
};

export default DeviceCheck;
