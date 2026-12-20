"use client";

export function DrawLoadingScreen() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="fixed inset-0 z-50 flex bg-[#d92b2b] p-3 sm:p-6">
      <div className="mx-auto flex w-full max-w-md flex-col items-center justify-center overflow-hidden rounded-[32px] bg-[#f5ead0] px-6 py-10 text-center sm:max-w-xl sm:rounded-[44px]">
        <div className="relative font-chunk leading-none text-[#0f4a3a]" aria-hidden>
          <span className="absolute -left-7 -top-2 -rotate-6 text-sm text-[#c8282a]">Secret</span>
          <span className="text-4xl">Santa</span>
          <svg viewBox="0 0 28 24" width="26" height="22" className="absolute -right-5 -top-3 rotate-12"><path fill="#c8282a" d="M3 20C4 9 11 2 20 3c4 .5 6 4 5 9l-2 8z" /><rect x="1" y="17" width="26" height="6" rx="3" fill="#fffaf0" /><circle cx="22" cy="4" r="3.2" fill="#fffaf0" /></svg>
        </div>

        <svg aria-hidden viewBox="0 0 380 230" className="mt-8 w-full max-w-[380px]">
          <defs>
            <pattern id="elf-g" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#2f7660" /><rect width="6" height="14" fill="#265f4d" /></pattern>
            <pattern id="elf-y" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#fbbb1f" /><rect width="6" height="14" fill="#e6a312" /></pattern>
          </defs>
          <rect x="330" y="26" width="36" height="182" rx="6" fill="#e6dbbd" />
          <polygon className="elf-beam" points="62,48 372,208 62,208" fill="#dcd0ae" />
          <circle className="elf-ring" cx="62" cy="40" r="27" fill="#fffaf0" />
          <circle className="elf-ring" cx="62" cy="40" r="11" fill="#dcd0ae" />
          <path d="M14 208 L46 142 Q50 134 58 142 L90 208 Z" fill="#e0d5b5" />
          <g className="elf-gift"><rect x="124" y="148" width="118" height="60" rx="10" fill="url(#elf-g)" /></g>
          <g className="elf-slider"><rect x="296" y="150" width="70" height="58" rx="6" fill="url(#elf-y)" /></g>
        </svg>

        <h2 className="mt-8 font-chunk text-4xl leading-[1.08] text-[#0f4a3a] sm:text-5xl">The elves are shuffling the names</h2>
        <p className="mt-4 max-w-xs font-ui text-sm leading-6 text-[#4d6153]">Checking every restriction so nobody draws themselves or someone they&apos;ve blocked.</p>
      </div>
    </div>
  );
}
