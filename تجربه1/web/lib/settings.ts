"use client";

export type CameraSource = "local" | "server";
export type ApiMode = "axon" | "custom";

export type Settings = {
  apiUrl: string;
  apiMode: ApiMode;
  enableTextOutput: boolean;
  enableVoiceOutput: boolean;
  chatAutoSend: boolean;
  cameraSource: CameraSource;
  localDeviceId: string;
};

const KEY = "axon369:settings";

export const DEFAULT_SETTINGS: Settings = {
  apiUrl:
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) ||
    "http://localhost:8000",
  apiMode: "axon",
  enableTextOutput: true,
  enableVoiceOutput: true,
  chatAutoSend: true,
  cameraSource: "local",
  localDeviceId: "",
};

export function loadSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const { apiKey: _removedApiKey, ...safeParsed } = parsed || {};
      const sanitized = { ...DEFAULT_SETTINGS, ...safeParsed };
      if (parsed && "apiKey" in parsed) {
        localStorage.setItem(KEY, JSON.stringify(sanitized));
      }
      return sanitized;
    }
  } catch {}
  return DEFAULT_SETTINGS;
}

export function saveSettings(s: Settings): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}
