"use client";

import { AlertCircle, Camera, WifiOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Settings } from "@/lib/settings";

type Props = {
  online: boolean;
  settings: Settings;
  videoRef: React.RefObject<HTMLVideoElement>;
  onLocalStatus?: (ok: boolean) => void;
  labels?: {
    localLive: string;
    localWaiting: string;
    serverLive: string;
    backendOfflineShort: string;
    openingLocal: string;
    chooseCamera: string;
    connectingServer: string;
    serverAlt: string;
    browserCamera: string;
    backendCamera: string;
    waitingStream: string;
    unreachableBackend: string;
    permissionHelp: string;
  };
};

const DEFAULT_LABELS: NonNullable<Props["labels"]> = {
  localLive: "Local camera live",
  localWaiting: "Local camera waiting",
  serverLive: "Server stream live",
  backendOfflineShort: "Backend offline",
  openingLocal: "Opening local camera...",
  chooseCamera: "Choose a camera in device settings",
  connectingServer: "Connecting to server camera...",
  serverAlt: "Server camera stream",
  browserCamera: "Browser camera",
  backendCamera: "Backend camera",
  waitingStream: "Waiting for camera stream...",
  unreachableBackend: "Unable to reach the backend",
  permissionHelp: "Open device settings to select a camera or grant permission.",
};

export default function CameraStream({ online, settings, videoRef, onLocalStatus, labels = DEFAULT_LABELS }: Props) {
  const [src, setSrc] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const isLocal = settings.cameraSource === "local";

  useEffect(() => {
    if (isLocal) {
      setSrc("");
      return;
    }

    if (online) {
      setLoaded(false);
      setSrc(`${settings.apiUrl.replace(/\/+$/, "")}/stream?t=${Date.now()}`);
    } else {
      setSrc("");
    }
  }, [isLocal, online, settings.apiUrl]);

  useEffect(() => {
    if (!isLocal) {
      stopLocalStream(streamRef.current);
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setLoaded(false);
      onLocalStatus?.(false);
      return;
    }

    let cancelled = false;

    const start = async () => {
      setLocalError(null);
      setLoaded(false);
      stopLocalStream(streamRef.current);
      streamRef.current = null;

      try {
        const constraints: MediaStreamConstraints = {
          video: settings.localDeviceId
            ? { deviceId: { exact: settings.localDeviceId }, width: 1280, height: 720 }
            : { width: 1280, height: 720 },
          audio: false,
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (cancelled) {
          stopLocalStream(stream);
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setLoaded(true);
        onLocalStatus?.(true);
      } catch (error) {
        setLocalError((error as Error | undefined)?.message || "Unable to open camera");
        onLocalStatus?.(false);
      }
    };

    void start();

    return () => {
      cancelled = true;
      onLocalStatus?.(false);
    };
  }, [isLocal, onLocalStatus, settings.localDeviceId, videoRef]);

  useEffect(() => {
    return () => {
      stopLocalStream(streamRef.current);
    };
  }, []);

  const statusOk = isLocal ? loaded : online && loaded;
  const statusLabel = isLocal
    ? loaded
      ? labels.localLive
      : labels.localWaiting
    : online
      ? labels.serverLive
      : labels.backendOfflineShort;

  return (
    <div className="scanline relative aspect-video w-full overflow-hidden bg-black">
      <Bracket className="right-3 top-3 border-r-2 border-t-2" />
      <Bracket className="left-3 top-3 border-l-2 border-t-2" />
      <Bracket className="bottom-3 right-3 border-b-2 border-r-2" />
      <Bracket className="bottom-3 left-3 border-b-2 border-l-2" />

      <div className="absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-black/55 px-3 py-1.5 text-xs text-white backdrop-blur-md">
        <span className={`h-2 w-2 rounded-full ${statusOk ? "bg-mix-good" : "bg-mix-bad"}`} />
        <span className="font-bold">{statusLabel}</span>
      </div>

      {isLocal && (
        <>
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
          {!loaded && !localError && (
            <LoadingOverlay
              text={
                settings.localDeviceId
                  ? labels.openingLocal
                  : labels.chooseCamera
              }
            />
          )}
          {localError && <ErrorOverlay text={localError} help={labels.permissionHelp} />}
        </>
      )}

      {!isLocal &&
        (online && src ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={labels.serverAlt}
              className="h-full w-full object-cover"
              onLoad={() => setLoaded(true)}
              onError={() => setLoaded(false)}
            />
            {!loaded && <LoadingOverlay text={labels.connectingServer} />}
          </>
        ) : (
          <OfflineState online={online} labels={labels} />
        ))}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4">
        <div className="flex items-center justify-between text-xs text-white/75">
          <span className="flex items-center gap-2">
            <Camera className="h-4 w-4" />
            <span>{isLocal ? labels.browserCamera : labels.backendCamera}</span>
          </span>
          <span className="font-mono">1280x720</span>
        </div>
      </div>
    </div>
  );
}

function stopLocalStream(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

function Bracket({ className }: { className: string }) {
  return <div className={`absolute z-10 h-6 w-6 border-mix-accent/80 ${className}`} aria-hidden />;
}

function LoadingOverlay({ text }: { text: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-black/50 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3">
        <div className="flex gap-1">
          <span className="dot-pulse" />
          <span className="dot-pulse" style={{ animationDelay: "0.15s" }} />
          <span className="dot-pulse" style={{ animationDelay: "0.3s" }} />
        </div>
        <p className="text-sm font-medium text-white/85">{text}</p>
      </div>
    </div>
  );
}

function ErrorOverlay({ text, help }: { text: string; help: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-black/70 p-6 backdrop-blur-sm">
      <div className="max-w-sm text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-mix-bad" />
        <p className="mt-3 text-sm font-bold text-white">{text}</p>
        <p className="mt-2 text-xs leading-5 text-white/60">
          {help}
        </p>
      </div>
    </div>
  );
}

function OfflineState({ online, labels }: { online: boolean; labels: NonNullable<Props["labels"]> }) {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="text-center text-white/65">
        <WifiOff className="mx-auto h-12 w-12" />
        <p className="mt-3 text-sm">
          {online ? labels.waitingStream : labels.unreachableBackend}
        </p>
      </div>
    </div>
  );
}
