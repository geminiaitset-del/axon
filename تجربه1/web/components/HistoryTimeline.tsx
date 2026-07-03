"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Clock, Play } from "lucide-react";
import type { IdentifyResult } from "@/lib/api";

type Props = {
  items: IdentifyResult[];
  onReplay?: (item: IdentifyResult) => void;
};

export default function HistoryTimeline({ items, onReplay }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="glass p-6 h-full"
    >
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2 rounded-lg bg-white/5 border border-white/10">
          <Clock className="h-4 w-4 text-mix-accent3" />
        </div>
        <h3 className="font-bold">السجل</h3>
        <span className="ms-auto text-xs text-white/40">آخر {items.length}</span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-white/40 text-center py-8">لا توجد تعرّفات سابقة بعد</p>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.li
                key={item.timestamp}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
                className="group flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 transition cursor-pointer"
                onClick={() => onReplay?.(item)}
              >
                <span className="h-9 w-9 shrink-0 rounded-lg bg-gradient-to-br from-mix-accent/30 to-mix-accent3/20 grid place-items-center border border-white/10 group-hover:scale-110 transition">
                  <Play className="h-3.5 w-3.5 text-mix-accent2 ms-0.5" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate">{item.name}</p>
                  <p className="text-xs text-white/40">
                    {timeAgo(item.timestamp)} · ثقة {Math.round(item.confidence * 100)}%
                  </p>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </motion.div>
  );
}

function timeAgo(ts: number): string {
  const diff = Math.max(0, Date.now() / 1000 - ts);
  if (diff < 60) return `قبل ${Math.floor(diff)} ث`;
  if (diff < 3600) return `قبل ${Math.floor(diff / 60)} د`;
  return `قبل ${Math.floor(diff / 3600)} س`;
}
