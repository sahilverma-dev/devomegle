/**
 * Device choices are remembered between visits so a returning user does not
 * have to re-pick their camera, microphone and speaker every time.
 *
 * Everything here is best effort: private browsing modes can throw on
 * localStorage, and a malformed value must never stop the app from booting.
 */
export interface DevicePreferences {
  audioInputId: string | null;
  videoInputId: string | null;
  audioOutputId: string | null;
}

const STORAGE_KEY = "devomegle:devices:v1";

export const EMPTY_DEVICE_PREFERENCES: DevicePreferences = {
  audioInputId: null,
  videoInputId: null,
  audioOutputId: null,
};

const asDeviceId = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

export const readDevicePreferences = (): DevicePreferences => {
  if (typeof window === "undefined") return EMPTY_DEVICE_PREFERENCES;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DEVICE_PREFERENCES;

    const parsed = JSON.parse(raw) as Partial<Record<keyof DevicePreferences, unknown>>;
    return {
      audioInputId: asDeviceId(parsed.audioInputId),
      videoInputId: asDeviceId(parsed.videoInputId),
      audioOutputId: asDeviceId(parsed.audioOutputId),
    };
  } catch {
    return EMPTY_DEVICE_PREFERENCES;
  }
};

export const writeDevicePreferences = (preferences: DevicePreferences) => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Storage is optional; the current session still uses the in-memory value.
  }
};
