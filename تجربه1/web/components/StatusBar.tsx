"use client";

import { motion } from "framer-motion";
import { Activity, Cpu, Wifi, WifiOff, Camera } from "lucide-react";
import type { CameraSource } from "@/lib/settings";

type Props = {
  online: boolean;
  cameraSource: CameraSource;
  health?: {
    camera: boolean;
    openrouter_key: boolean;
    model: string;
    voice: string;
  } | null;
};

function voiceLabel(voice: string): string {
  if (voice === "ar-SA-ZariyahNeural") return "AXON Voice";
  return voice;
}

export default function StatusBar({ online, cameraSource, health }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass px-4 py-3 flex flex-wrap items-center gap-4 text-xs"
    >
      <StatusPill
        ok={online}
        icon={online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
        label="الخادم"
        value={online ? "متصل" : "غير متصل"}
      />
      {cameraSource === "server" ? (
        <StatusPill
          ok={!!health?.camera}
          icon={<Activity className="h-3.5 w-3.5" />}
          label="كاميرا الخادم"
          value={health?.camera ? "تعمل" : "متوقفة"}
        />
      ) : (
        <StatusPill
          ok={true}
          icon={<Camera className="h-3.5 w-3.5" />}
          label="الكاميرا"
          value="محلية"
        />
      )}
      <StatusPill
        ok={online}
        icon={<Cpu className="h-3.5 w-3.5" />}
        label="AXON 369 API"
        value={online ? "Protected backend config" : "Waiting"}
      />
      <div className="ms-auto flex items-center gap-4 text-mix-textSecondary/50 font-mono text-[10px]">
        {health?.voice && <span>🗣️ {voiceLabel(health.voice)}</span>}
      </div>
    </motion.div>
  );
}

function StatusPill({
  ok,
  icon,
  label,
  value,
}: {
  ok: boolean;
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`h-2 w-2 rounded-full ${ok ? "bg-mix-good" : "bg-mix-bad"} ${
          ok ? "animate-pulse" : ""
        }`}
      />
      <span className="text-mix-textSecondary">{icon}</span>
      <span className="text-mix-textSecondary/90">{label}:</span>
      <span className={`font-bold ${ok ? "text-mix-textPrimary" : "text-mix-bad"}`}>{value}</span>
    </div>
  );
}
