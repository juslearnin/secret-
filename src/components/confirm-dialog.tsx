"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, Gift } from "lucide-react";

export type ConfirmRequest = {
  message: string;
  title?: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
};

// An in-app replacement for window.confirm so the question matches the rest of the site.
export function ConfirmDialog({ request, busy, onClose }: { request: ConfirmRequest | null; busy?: boolean; onClose: () => void }) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!request) return;
    confirmRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request, onClose]);

  if (!request) return null;
  const danger = Boolean(request.danger);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-[#17251f]/45 p-4 backdrop-blur-[2px]" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text" className="toast-in w-full max-w-sm overflow-hidden rounded-[24px] border border-[#e6ddca] bg-[#fffdf7] shadow-2xl">
        <div className={`h-1.5 ${danger ? "bg-[#b02a28]" : "bg-[#e0a21a]"}`} />
        <div className="p-6">
          <span className={`grid h-11 w-11 place-items-center rounded-full ${danger ? "bg-[#fbe6e2] text-[#b02a28]" : "bg-[#fbf0d3] text-[#9a6a07]"}`}>{danger ? <AlertTriangle size={22} /> : <Gift size={22} />}</span>
          <h2 id="confirm-title" className="mt-4 font-serif text-xl font-semibold text-[#213c31]">{request.title ?? "Are you sure?"}</h2>
          <p id="confirm-text" className="mt-1.5 text-sm leading-6 text-[#5f6e63]">{request.message}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" disabled={busy} className="outline-button !py-2.5" onClick={onClose}>Cancel</button>
            <button ref={confirmRef} type="button" disabled={busy} onClick={request.onConfirm}
              className={`inline-flex items-center rounded-full px-5 py-2.5 font-ui text-sm font-medium text-[#fffaf0] disabled:opacity-60 ${danger ? "bg-[#b02a28] hover:bg-[#962220]" : "bg-[#9b1c1f] hover:bg-[#b3242a]"}`}>
              {request.confirmLabel ?? "Confirm"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
