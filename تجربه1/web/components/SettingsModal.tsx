"use client";

import {
  Camera,
  Globe,
  RefreshCw,
  Save,
  Server,
  Volume2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { LANGUAGE_DIR, translations, type Language } from "@/lib/i18n";
import type { Settings } from "@/lib/settings";

const AXON_DEFAULT_API_URL =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:8000";

type Props = {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  onChange: (settings: Settings) => void;
  allowApiSettings?: boolean;
  language: Language;
};

export default function SettingsModal({
  open,
  onClose,
  settings,
  onChange,
  allowApiSettings = true,
  language,
}: Props) {
  const t = translations[language];
  const dir = LANGUAGE_DIR[language];
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [draft, setDraft] = useState<Settings>(settings);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadingDevices, setLoadingDevices] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setSaveError(null);
    }
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    void refreshDevices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open || !navigator.mediaDevices?.addEventListener) return;

    const onDeviceChange = () => {
      void refreshDevices();
    };

    navigator.mediaDevices.addEventListener("devicechange", onDeviceChange);
    return () => {
      navigator.mediaDevices.removeEventListener("devicechange", onDeviceChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const refreshDevices = async () => {
    setPermissionError(null);
    setLoadingDevices(true);

    try {
      // Permission is requested only so camera labels are available in the selector.
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch (error) {
      setPermissionError(
        `${t.settings.permissionError} ${(error as Error | undefined)?.message || ""}`.trim()
      );
    }

    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const cameras = list.filter((device) => device.kind === "videoinput");
      setDevices(cameras);
      if (!draft.localDeviceId && cameras[0]?.deviceId) {
        setDraft((previous) => ({ ...previous, localDeviceId: cameras[0].deviceId }));
      }
    } catch (error) {
      setPermissionError((error as Error | undefined)?.message || t.settings.unableDevices);
    } finally {
      setLoadingDevices(false);
    }
  };

  const save = () => {
    if (
      allowApiSettings &&
      draft.apiMode === "custom" &&
      !/^https?:\/\/.+/i.test(draft.apiUrl.trim())
    ) {
      setSaveError(t.common.validationMessage);
      return;
    }

    onChange({
      ...draft,
      apiUrl: draft.apiUrl.trim() || AXON_DEFAULT_API_URL,
    });
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
      dir={dir}
    >
      <section
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-mix-border bg-mix-panel p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-mix-textSecondary">
              {t.settings.modalKicker}
            </p>
            <h2 className="mt-1 text-xl font-black">{t.settings.modalTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg border border-mix-border text-mix-textSecondary transition hover:text-mix-textPrimary"
            aria-label={t.settings.closeSettings}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-5">
          <section>
            <SettingLabel label={t.settings.cameraSource} />
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <OptionButton
                active={draft.cameraSource === "local"}
                icon={<Camera className="h-4 w-4" />}
                label={t.settings.localCamera}
                detail={t.settings.localCameraDetail}
                onClick={() => setDraft((previous) => ({ ...previous, cameraSource: "local" }))}
              />
              <OptionButton
                active={draft.cameraSource === "server"}
                icon={<Server className="h-4 w-4" />}
                label={t.settings.serverCamera}
                detail={t.settings.serverCameraDetail}
                onClick={() => setDraft((previous) => ({ ...previous, cameraSource: "server" }))}
              />
            </div>
          </section>

          {draft.cameraSource === "local" && (
            <section>
              <div className="flex items-center justify-between gap-3">
                <SettingLabel label={t.settings.localDevice} />
                <button
                  type="button"
                  onClick={() => void refreshDevices()}
                  disabled={loadingDevices}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-mix-accent disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingDevices ? "animate-spin" : ""}`} />
                  {t.common.refresh}
                </button>
              </div>
              <select
                value={draft.localDeviceId}
                onChange={(event) => setDraft({ ...draft, localDeviceId: event.target.value })}
                className="mt-2 w-full rounded-lg border border-mix-border bg-mix-surface px-3 py-3 text-sm outline-none transition focus:border-mix-accent"
                aria-label={t.settings.selectCamera}
              >
                <option value="">{t.settings.selectCamera}</option>
                {devices.map((device, index) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label || `${t.settings.cameraOption} ${index + 1}`}
                  </option>
                ))}
              </select>
              {permissionError && (
                <p className="mt-2 text-xs leading-5 text-mix-bad">{permissionError}</p>
              )}
              {!permissionError && devices.length === 0 && !loadingDevices && (
                <p className="mt-2 text-xs leading-5 text-mix-textSecondary">
                  {t.settings.noCameraDevices}
                </p>
              )}
            </section>
          )}

          {allowApiSettings && (
            <>
              <section>
                <SettingLabel label={t.settings.apiMode} />
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <OptionButton
                    active={draft.apiMode === "axon"}
                    icon={<Server className="h-4 w-4" />}
                    label={t.settings.axonBackend}
                    detail={t.settings.axonBackendDetail}
                    onClick={() =>
                      setDraft((previous) => ({
                        ...previous,
                        apiMode: "axon",
                        apiUrl: AXON_DEFAULT_API_URL,
                      }))
                    }
                  />
                  <OptionButton
                    active={draft.apiMode === "custom"}
                    icon={<Globe className="h-4 w-4" />}
                    label={t.settings.customEndpoint}
                    detail={t.settings.customEndpointDetail}
                    onClick={() => setDraft((previous) => ({ ...previous, apiMode: "custom" }))}
                  />
                </div>
              </section>

              <section>
                <SettingLabel label={draft.apiMode === "custom" ? t.settings.customApiUrl : t.settings.apiUrl} />
                <input
                  value={draft.apiUrl}
                  onChange={(event) => setDraft({ ...draft, apiUrl: event.target.value })}
                  disabled={draft.apiMode !== "custom"}
                  placeholder="http://localhost:8000"
                  className="mt-2 w-full rounded-lg border border-mix-border bg-mix-surface px-3 py-3 font-mono text-sm outline-none transition focus:border-mix-accent disabled:opacity-70"
                  dir="ltr"
                />
              </section>

              <section className="rounded-lg border border-mix-accent/25 bg-mix-accent/10 px-3 py-3">
                <SettingLabel label={t.settings.protectedConfig} />
                <p className="mt-1 text-xs font-bold leading-5 text-mix-textSecondary">
                  {t.settings.protectedConfigDetail}
                </p>
              </section>
            </>
          )}

          <section>
            <SettingLabel label={t.settings.outputControls} />
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <OptionButton
                active={draft.enableTextOutput}
                icon={<Globe className="h-4 w-4" />}
                label={draft.enableTextOutput ? t.settings.textOn : t.settings.textOff}
                detail={t.settings.textDetail}
                onClick={() =>
                  setDraft((previous) => ({
                    ...previous,
                    enableTextOutput: !previous.enableTextOutput,
                  }))
                }
              />
              <OptionButton
                active={draft.enableVoiceOutput}
                icon={<Volume2 className="h-4 w-4" />}
                label={draft.enableVoiceOutput ? t.settings.voiceOn : t.settings.voiceOff}
                detail={t.settings.voiceDetail}
                onClick={() =>
                  setDraft((previous) => ({
                    ...previous,
                    enableVoiceOutput: !previous.enableVoiceOutput,
                  }))
                }
              />
            </div>
          </section>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            className="h-11 flex-1 rounded-lg border border-mix-border bg-mix-surface text-sm font-bold transition hover:border-mix-accent/60"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={save}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-mix-accent text-sm font-extrabold text-white transition hover:bg-mix-accent2"
          >
            <Save className="h-4 w-4" />
            {t.settings.saveSettings}
          </button>
        </div>
        {saveError && (
          <p className="mt-3 rounded-lg border border-mix-bad/30 bg-mix-bad/10 px-3 py-2 text-sm font-bold text-mix-bad">
            {saveError}
          </p>
        )}
      </section>
    </div>
  );
}

function SettingLabel({ label }: { label: string }) {
  return (
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-mix-textSecondary">
      {label}
    </p>
  );
}

function OptionButton({
  active,
  icon,
  label,
  detail,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-3 text-start transition ${
        active
          ? "border-mix-accent bg-mix-accent/10 text-mix-textPrimary"
          : "border-mix-border bg-mix-surface text-mix-textSecondary hover:border-mix-accent/60"
      }`}
    >
      <span className="flex items-center gap-2">
        <span className={active ? "text-mix-accent" : "text-mix-textSecondary"}>{icon}</span>
        <span className="text-sm font-extrabold">{label}</span>
      </span>
      <span className="mt-1 block text-xs leading-5 text-mix-textSecondary">{detail}</span>
    </button>
  );
}
