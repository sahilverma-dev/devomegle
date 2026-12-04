import { useCallback, useEffect, useMemo, useState } from "react";

export interface MediaDeviceGroups {
  devices: MediaDeviceInfo[];
  cameras: MediaDeviceInfo[];
  microphones: MediaDeviceInfo[];
  speakers: MediaDeviceInfo[];
  refresh: () => Promise<void>;
}

/**
 * Enumerates inputs and outputs and keeps the list current while a menu or the
 * device check is on screen. Labels only become readable after getUserMedia has
 * been granted, which both call sites request before showing the list.
 */
export const useMediaDevices = (active = true): MediaDeviceGroups => {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  const refresh = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) {
      return;
    }

    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(
        list.filter(
          (device) =>
            device.kind === "audioinput" ||
            device.kind === "videoinput" ||
            device.kind === "audiooutput"
        )
      );
    } catch {
      // Enumeration is best effort; keep whatever list we already have.
    }
  }, []);

  useEffect(() => {
    if (!active) return;

    void refresh();

    const media = navigator.mediaDevices;
    if (!media?.addEventListener) return;

    const handleChange = () => void refresh();
    media.addEventListener("devicechange", handleChange);
    return () => media.removeEventListener("devicechange", handleChange);
  }, [active, refresh]);

  return useMemo(
    () => ({
      devices,
      cameras: devices.filter((device) => device.kind === "videoinput"),
      microphones: devices.filter((device) => device.kind === "audioinput"),
      speakers: devices.filter((device) => device.kind === "audiooutput"),
      refresh,
    }),
    [devices, refresh]
  );
};
