"use client";

import { Pause, Play, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Props = { src: string; autoPlay?: boolean };

const BARS = 24;

export default function AudioPlayer({ src, autoPlay }: Props) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setProgress(0);
    if (autoPlay) {
      el.play().catch(() => {
        /* autoplay may be blocked; user can press play */
      });
    }
  }, [src, autoPlay]);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) el.play();
    else el.pause();
  };

  return (
    <div className="glass-strong rounded-2xl p-4 flex items-center gap-4">
      <button
        onClick={toggle}
        className="relative h-12 w-12 shrink-0 rounded-full bg-gradient-to-br from-mix-accent to-mix-accent2 grid place-items-center shadow-lg shadow-mix-accent/40 hover:scale-105 active:scale-95 transition"
        aria-label={playing ? "إيقاف" : "تشغيل"}
      >
        {playing ? (
          <Pause className="h-5 w-5 text-white" />
        ) : (
          <Play className="h-5 w-5 text-white ms-0.5" />
        )}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1 h-8" aria-hidden>
          {Array.from({ length: BARS }).map((_, i) => (
            <span
              key={i}
              className="flex-1 rounded-full bg-gradient-to-t from-mix-accent/70 to-mix-accent2 transition-all"
              style={{
                height: playing
                  ? `${20 + Math.sin((Date.now() / 200 + i) * 0.7) * 18 + Math.random() * 8}%`
                  : "12%",
                animation: playing
                  ? `wave 1.2s ease-in-out infinite`
                  : undefined,
                animationDelay: `${i * 50}ms`,
                opacity: i / BARS < progress ? 1 : 0.5,
              }}
            />
          ))}
        </div>
      </div>

      <div className="shrink-0 text-white/60 flex items-center gap-2 text-xs">
        <Volume2 className="h-4 w-4" />
        <span className="font-mono">{Math.round(progress * 100)}%</span>
      </div>

      <audio
        ref={ref}
        src={src}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(1);
        }}
        onTimeUpdate={(e) => {
          const a = e.currentTarget;
          if (a.duration) setProgress(a.currentTime / a.duration);
        }}
        preload="auto"
        hidden
      />
    </div>
  );
}
