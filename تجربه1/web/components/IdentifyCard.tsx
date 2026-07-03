"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Eye, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import {
  audioUrl,
  identifyFromBlob,
  identifyFromServer,
  type IdentifyResult,
} from "@/lib/api";
import type { Settings } from "@/lib/settings";
import AudioPlayer from "./AudioPlayer";

type Props = {
  online: boolean;
  settings: Settings;
  videoRef: React.RefObject<HTMLVideoElement>;
  onResult: (r: IdentifyResult) => void;
};

async function captureFrameBlob(video: HTMLVideoElement): Promise<Blob> {
  const w = video.videoWidth || 1280;
  const h = video.videoHeight || 720;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas غير مدعوم في هذا المتصفح");
  ctx.drawImage(video, 0, 0, w, h);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("فشل التقاط الإطار"))),
      "image/jpeg",
      0.85
    );
  });
}

export default function IdentifyCard({ online, settings, videoRef, onResult }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IdentifyResult | null>(null);
  const [autoMode, setAutoMode] = useState(false);
  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isLocal = settings.cameraSource === "local";

  const run = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      let r: IdentifyResult;
      if (isLocal) {
        const v = videoRef.current;
        if (!v || v.readyState < 2) {
          throw new Error("الكاميرا المحلية ليست جاهزة. اختر كاميرا من ⚙ الإعدادات.");
        }
        const blob = await captureFrameBlob(v);
        r = await identifyFromBlob(settings.apiUrl, blob);
      } else {
        r = await identifyFromServer(settings.apiUrl);
      }
      setResult(r);
      onResult(r);
    } catch (e: any) {
      setError(e?.message || "حدث خطأ غير معروف");
    } finally {
      setLoading(false);
      if (autoMode) {
        autoTimer.current = setTimeout(run, 4000);
      }
    }
  };

  const toggleAuto = () => {
    if (autoMode) {
      setAutoMode(false);
      if (autoTimer.current) clearTimeout(autoTimer.current);
    } else {
      setAutoMode(true);
      run();
    }
  };

  const canIdentify = isLocal
    ? !!videoRef.current && videoRef.current.readyState >= 2
    : online;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1 }}
      className="glass glow-border p-6 md:p-8 relative overflow-hidden"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-mix-accent/30 to-mix-accent2/20 border border-white/10">
            <Eye className="h-5 w-5 text-mix-accent2" />
          </div>
          <div>
            <h2 className="text-lg font-bold">ماذا ترى الكاميرا؟</h2>
            <p className="text-xs text-white/50">تعرّف فوري بالعربية + نطق</p>
          </div>
        </div>

        <button
          onClick={toggleAuto}
          disabled={!canIdentify}
          className={`text-xs px-3 py-1.5 rounded-full border transition ${
            autoMode
              ? "bg-mix-accent/20 border-mix-accent/50 text-mix-accent2"
              : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
          } disabled:opacity-40 disabled:cursor-not-allowed`}
        >
          {autoMode ? "تلقائي ●" : "تلقائي"}
        </button>
      </div>

      <motion.button
        whileHover={canIdentify && !loading ? { scale: 1.02 } : undefined}
        whileTap={canIdentify && !loading ? { scale: 0.98 } : undefined}
        onClick={run}
        disabled={!canIdentify || loading}
        className="group relative w-full overflow-hidden rounded-2xl py-5 px-6 font-bold text-base shadow-lg shadow-mix-accent/20 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span
          className="absolute inset-0 bg-gradient-to-r from-mix-accent via-mix-accent2 to-mix-accent3 opacity-90 group-hover:opacity-100 transition"
          aria-hidden
        />
        <span
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.35),transparent_55%)] opacity-0 group-hover:opacity-100 transition"
          aria-hidden
        />
        <span className="relative flex items-center justify-center gap-3 text-white">
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>يحلّل المشهد...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              <span>تعرّف الآن</span>
            </>
          )}
        </span>
      </motion.button>

      <div className="mt-6 min-h-[180px]">
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-xl bg-mix-bad/10 border border-mix-bad/30 p-4 text-sm text-mix-bad"
            >
              <strong className="block mb-1">خطأ:</strong>
              {error}
            </motion.div>
          )}

          {!error && result && (
            <motion.div
              key={result.timestamp}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="space-y-4"
            >
              <div>
                <p className="text-xs uppercase tracking-widest text-white/40 mb-2">
                  الشيء المكتشف
                </p>
                <h3 className="font-display text-4xl md:text-5xl font-black gradient-text leading-tight">
                  {result.name}
                </h3>
                {result.description && (
                  <p className="mt-3 text-white/80 leading-relaxed">{result.description}</p>
                )}
              </div>

              <div className="flex items-center gap-4 text-xs text-white/50">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-mix-good" />
                  ثقة {Math.round(result.confidence * 100)}%
                </span>
              </div>

              <AudioPlayer
                src={audioUrl(settings.apiUrl, result.audio_url)}
                autoPlay
                key={result.audio_url}
              />
            </motion.div>
          )}

          {!error && !result && !loading && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-[180px] text-center text-white/40"
            >
              <Sparkles className="h-10 w-10 mb-3 opacity-50" />
              <p className="text-sm">
                {canIdentify
                  ? "وجِّه الكاميرا نحو شيء واضغط الزر"
                  : isLocal
                    ? "اختر كاميرا من الإعدادات للبدء"
                    : "الخادم غير متصل — افتح الإعدادات"}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
