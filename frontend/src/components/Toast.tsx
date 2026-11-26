"use client";

import { AnimatePresence, motion } from "motion/react";

import { EXPLORER_URL } from "@/lib/config";
import { EASE } from "@/lib/motion";

export type ToastState =
  | { kind: "pending"; text: string }
  | { kind: "success"; text: string; hash: string }
  | { kind: "error"; text: string };

type Props = { toast: ToastState | null; onClose: () => void };

export function Toast({ toast, onClose }: Props) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.kind + toast.text}
            role="status"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="glass pointer-events-auto flex max-w-md items-center gap-3 rounded-full py-2.5 pl-3 pr-5 text-[14px] shadow-[0_20px_60px_-20px_rgba(8,40,190,0.5)] ring-1 ring-black/5"
          >
            <Icon kind={toast.kind} />
            <span className="leading-snug">{toast.text}</span>
            {toast.kind === "success" && toast.hash && (
              <a
                href={`${EXPLORER_URL}/tx/${toast.hash}`}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 text-azul hover:underline"
              >
                ver ↗
              </a>
            )}
            {toast.kind !== "pending" && (
              <button
                onClick={onClose}
                aria-label="Cerrar"
                className="-mr-2 ml-1 shrink-0 rounded-full px-2 text-ink/40 transition-colors hover:text-ink"
              >
                ×
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Icon({ kind }: { kind: ToastState["kind"] }) {
  if (kind === "pending") {
    return (
      <motion.span
        className="block h-5 w-5 shrink-0 rounded-full border-2 border-azul/20 border-t-azul"
        animate={{ rotate: 360 }}
        transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
      />
    );
  }
  const success = kind === "success";
  return (
    <span
      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] text-white ${success ? "bg-azul" : "bg-ink"}`}
    >
      {success ? "✓" : "!"}
    </span>
  );
}
