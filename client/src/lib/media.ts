/**
 * Output selection is still uneven across browsers. Chromium supports
 * `setSinkId`; Safari and Firefox may not, so every call site feature-detects
 * instead of assuming the speaker picker will work.
 */
export type SinkCapableMediaElement = HTMLMediaElement & {
  setSinkId?: (sinkId: string) => Promise<void>;
};

export const supportsAudioOutputSelection = (): boolean => {
  if (typeof window === "undefined" || typeof HTMLMediaElement === "undefined") {
    return false;
  }

  return (
    typeof (HTMLMediaElement.prototype as SinkCapableMediaElement).setSinkId ===
    "function"
  );
};

export const applyAudioOutput = async (
  element: HTMLMediaElement | null,
  deviceId: string | null
): Promise<boolean> => {
  if (!element || !deviceId) return false;

  const sink = element as SinkCapableMediaElement;
  if (typeof sink.setSinkId !== "function") return false;

  try {
    await sink.setSinkId(deviceId);
    return true;
  } catch {
    // The device may have been unplugged between enumeration and use.
    return false;
  }
};

/** Maps a getUserMedia rejection to something a person can act on. */
export const describeMediaError = (error: unknown): string => {
  const name =
    error instanceof DOMException
      ? error.name
      : typeof (error as { name?: unknown })?.name === "string"
        ? ((error as { name: string }).name)
        : "";

  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "Camera and microphone access is blocked. Allow it in your browser, then try again.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera or microphone was found. Connect one and try again.";
    case "NotReadableError":
    case "TrackStartError":
      return "Your camera or microphone is in use by another app. Close it and try again.";
    case "OverconstrainedError":
      return "The saved device is no longer available. Pick another one below.";
    default:
      return "Could not start your camera and microphone. Try again.";
  }
};
