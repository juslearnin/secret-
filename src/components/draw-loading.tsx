"use client";

import { ConveyorScene, LedSign } from "@/components/workshop-art";

export function DrawLoadingScreen() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="iris-in fixed inset-0 z-50 flex bg-[#f5ead0]">
      <div className="mx-auto flex w-full max-w-md flex-col items-center justify-center overflow-hidden px-6 py-10 text-center sm:max-w-xl">
        <div className="relative font-chunk leading-none text-[#0f4a3a]" aria-hidden>
          <span className="absolute -left-7 -top-2 -rotate-6 text-sm text-[#c8282a]">Secret</span>
          <span className="text-4xl">Santa</span>
          <svg viewBox="0 0 28 24" width="26" height="22" className="absolute -right-5 -top-3 rotate-12"><path fill="#c8282a" d="M3 20C4 9 11 2 20 3c4 .5 6 4 5 9l-2 8z" /><rect x="1" y="17" width="26" height="6" rx="3" fill="#fffaf0" /><circle cx="22" cy="4" r="3.2" fill="#fffaf0" /></svg>
        </div>

        <ConveyorScene className="mt-8 w-full max-w-[420px] drop-shadow-[0_18px_22px_rgba(15,74,58,.25)]" />

        <LedSign text="Shuffling names • Checking restrictions • Wrapping up" className="mt-6 w-full max-w-[420px]" />
        <h2 className="mt-6 font-chunk text-4xl leading-[1.08] text-[#0f4a3a] sm:text-5xl">The elves are shuffling the names</h2>
        <p className="mt-4 max-w-xs font-ui text-sm leading-6 text-[#4d6153]">Checking every restriction so nobody draws themselves or someone they&apos;ve blocked.</p>
      </div>
    </div>
  );
}
