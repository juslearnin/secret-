"use client";

import { useEffect, type ReactNode } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";

export type ToastTone = "success" | "error" | "info";
export type ToastData = { id: number; text: string; tone: ToastTone; action?: { label: string; onClick: () => void; busyLabel?: string } };

const TONES: Record<ToastTone, { ring: string; icon: ReactNode; bar: string; chip: string }> = {
  success: { ring: "border-[#bfd8c6]", icon: <CheckCircle2 size={20} />, bar: "bg-[#2f8a5f]", chip: "bg-[#e3f2e8] text-[#1f6e49]" },
  error: { ring: "border-[#e8c3bd]", icon: <XCircle size={20} />, bar: "bg-[#c8282a]", chip: "bg-[#fbe6e2] text-[#b02a28]" },
  info: { ring: "border-[#e4dac6]", icon: <Info size={20} />, bar: "bg-[#e0a21a]", chip: "bg-[#fbf0d3] text-[#9a6a07]" },
};

const LABEL: Record<ToastTone, string> = { success: "Done", error: "Something went wrong", info: "Heads up" };

export function Toast({ toast, busy, onClose }: { toast: ToastData | null; busy?: boolean; onClose: () => void }) {
  // Errors stay a little longer; a pending action keeps the toast open until it is dealt with.
  const duration = toast?.tone === "error" ? 7000 : 4200;
  useEffect(() => {
    if (!toast || toast.action) return;
    const timer = window.setTimeout(onClose, duration);
    return () => window.clearTimeout(timer);
  }, [toast, duration, onClose]);

  if (!toast) return null;
  const tone = TONES[toast.tone];
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-3 sm:bottom-6 sm:justify-end sm:px-6">
      <div
        key={toast.id}
        role={toast.tone === "error" ? "alert" : "status"}
        aria-live={toast.tone === "error" ? "assertive" : "polite"}
        className={`toast-in pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl border bg-[#fffdf7] shadow-[0_18px_40px_-18px_rgba(33,60,49,.55)] ${tone.ring}`}
      >
        <div className="flex items-start gap-3 px-4 py-3.5">
          <span className={`relative mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${tone.chip}`}>{tone.icon}{toast.tone === "success" && [["-top-1 -right-1", "0s"], ["-bottom-1 -left-1", ".15s"], ["-top-2 left-1", ".3s"]].map(([pos, d]) => <span key={pos} aria-hidden className={`glitter-dot absolute h-1.5 w-1.5 rounded-full bg-[#f4a95f] ${pos}`} style={{ animationDelay: d }} />)}</span>
          <div className="min-w-0 flex-1">
            <p className="font-ui text-[10px] font-semibold uppercase tracking-[.16em] text-[#8a968c]">{LABEL[toast.tone]}</p>
            <p className="mt-0.5 break-words text-sm leading-5 text-[#213c31]">{toast.text}</p>
            {toast.action && (
              <button disabled={busy} className="mt-1.5 text-sm font-semibold text-[#245543] underline underline-offset-4 disabled:opacity-50" onClick={toast.action.onClick}>
                {busy ? toast.action.busyLabel ?? "Working…" : toast.action.label}
              </button>
            )}
          </div>
          <button aria-label="Dismiss notification" className="rounded-full p-1 text-[#8a968c] hover:bg-[#f1ece0] hover:text-[#213c31]" onClick={onClose}><X size={16} /></button>
        </div>
        {!toast.action && <span className={`toast-bar absolute inset-x-0 bottom-0 h-1 origin-left ${tone.bar}`} style={{ animationDuration: `${duration}ms` }} />}
      </div>
    </div>
  );
}
