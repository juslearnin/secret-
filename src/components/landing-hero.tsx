"use client";

import { ArrowRight } from "lucide-react";
import { LightsGarland } from "@/components/workshop-art";

type LandingHeroProps = {
  onStart: () => void;
  onJoin: () => void;
  onLogin: () => void;
};

const display = { fontFamily: "var(--font-display), system-ui, sans-serif" } as const;
const mono = { fontFamily: "var(--font-ui-mono), ui-monospace, monospace" } as const;

function Star({ className, size = 44, fill = "#f4a95f" }: { className: string; size?: number; fill?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} className={`hero-twinkle absolute ${className}`} style={{ "--d": `${(size % 7) * 0.4}s` } as React.CSSProperties}>
      <path fill={fill} stroke={fill} strokeWidth="1.6" strokeLinejoin="round" d="M12 2.2l2.9 6.2 6.7.8-4.9 4.6 1.3 6.7L12 17.2l-6 3.3 1.3-6.7L2.4 9.2l6.7-.8z" />
    </svg>
  );
}

function Sparkle({ className, size = 22 }: { className: string; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} className={`hero-twinkle absolute ${className}`} style={{ "--d": `${(size % 5) * 0.5}s` } as React.CSSProperties}>
      <path fill="#fffaf0" d="M12 0c.9 6.3 3.2 9.4 12 12-8.8 2.6-11.1 5.7-12 12-.9-6.3-3.2-9.4-12-12C8.8 9.4 11.1 6.3 12 0z" />
    </svg>
  );
}

function SantaIllustration({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 340 420" className={className}>
      <defs>
        <radialGradient id="beard" cx="45%" cy="35%" r="75%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#dfe6e2" /></radialGradient>
        <linearGradient id="hat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e23a32" /><stop offset="1" stopColor="#b5201f" /></linearGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#04412a" floodOpacity=".35" /></filter>
      </defs>
      <g filter="url(#soft)">
        {/* beard: sweeps from the ear down to a point at the lower right */}
        <path fill="url(#beard)" d="M104 176C60 250 78 346 170 392c58 22 124 8 160-32-52-6-76-36-78-72-2-36-14-64-52-88z" />
        <path fill="none" stroke="#c5cfc9" strokeWidth="3" strokeLinecap="round" d="M118 262c26 44 64 70 116 80M150 240c22 38 56 62 102 72M178 230c16 28 44 48 84 56M100 222c8 32 30 62 62 82" />
        {/* face in profile with a rounded nose */}
        <path fill="#f1b595" d="M140 168C190 148 252 160 268 208l24 16c10 6 10 18 0 22l-24 6c-14 40-62 54-100 38-26-12-34-44-28-122z" />
        <circle cx="236" cy="246" r="16" fill="#e8977c" opacity=".55" />
        {/* brow + eye */}
        <path fill="none" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" d="M196 192q18-14 40-4" />
        <path fill="none" stroke="#3b2a28" strokeWidth="5" strokeLinecap="round" d="M204 210q12-9 26 0" />
        {/* moustache */}
        <path fill="#ffffff" stroke="#c5cfc9" strokeWidth="2" d="M150 268c8-26 50-32 82-16 22 10 48 8 70-4 0 32-34 54-70 48-34-6-72 0-82-28z" />
        <path fill="none" stroke="#c5cfc9" strokeWidth="3" strokeLinecap="round" d="M186 274c22 6 48 4 76-8" />
        {/* hat */}
        <path fill="url(#hat)" d="M92 150C80 68 148 18 216 28c56 8 86 62 70 124z" />
        <path fill="url(#hat)" d="M112 46C70 64 42 114 36 188l40 8c4-46 22-84 50-108z" />
        <path fill="none" stroke="#8f1717" strokeWidth="3" strokeLinecap="round" opacity=".45" d="M132 40c-26 30-38 70-34 108M196 32c-10 40-8 80 4 118" />
        {/* fur trim + pompom */}
        <rect x="74" y="130" width="232" height="46" rx="23" fill="#ffffff" />
        <path fill="none" stroke="#d8e0dc" strokeWidth="3" strokeLinecap="round" d="M100 150h30M152 162h38M224 148h32" />
        <circle cx="44" cy="196" r="30" fill="#ffffff" />
        <circle cx="36" cy="188" r="8" fill="#e6ece8" />
      </g>
    </svg>
  );
}

const SNOW = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 53) % 100,
  size: 3 + (i % 4) * 1.5,
  dur: 11 + (i % 5) * 2.5,
  delay: -(i * 1.7),
  dx: (i % 2 ? 1 : -1) * (20 + (i % 3) * 14),
}));

export function LandingHero({ onStart, onJoin, onLogin }: LandingHeroProps) {
  return (
    <section aria-labelledby="hero-title" className="hero-stage relative isolate z-10 bg-[#087a49] p-2.5 sm:p-5">
      <div className="relative mx-auto min-h-[640px] max-w-[1180px] overflow-hidden rounded-[36px] bg-[#008a52] sm:min-h-[min(88vh,760px)] sm:rounded-[64px]">
        <div aria-hidden className="hero-veil absolute inset-0 z-40 grid place-items-center bg-[#008a52]">
          <div className="flex items-center gap-5">
            <svg viewBox="0 0 24 24" width="22" height="22" className="intro-spark" style={{ animationDelay: ".1s" }}><path fill="#fffaf0" d="M12 0c.9 6.3 3.2 9.4 12 12-8.8 2.6-11.1 5.7-12 12-.9-6.3-3.2-9.4-12-12C8.8 9.4 11.1 6.3 12 0z" /></svg>
            <svg viewBox="0 0 24 24" width="54" height="54" className="intro-star"><path fill="#f4a95f" stroke="#f4a95f" strokeWidth="1.6" strokeLinejoin="round" d="M12 2.2l2.9 6.2 6.7.8-4.9 4.6 1.3 6.7L12 17.2l-6 3.3 1.3-6.7L2.4 9.2l6.7-.8z" /></svg>
            <svg viewBox="0 0 24 24" width="22" height="22" className="intro-spark" style={{ animationDelay: ".25s" }}><path fill="#fffaf0" d="M12 0c.9 6.3 3.2 9.4 12 12-8.8 2.6-11.1 5.7-12 12-.9-6.3-3.2-9.4-12-12C8.8 9.4 11.1 6.3 12 0z" /></svg>
          </div>
        </div>
        <LightsGarland className="pointer-events-none absolute inset-x-0 top-0 z-[6] h-9 w-full" count={30} />
        {/* soft cloud-shaped layers behind the stage */}
        <div aria-hidden className="absolute -bottom-24 left-1/2 h-72 w-[112%] -translate-x-1/2 rounded-[50%] bg-[#007a49]" />
        <div aria-hidden className="absolute -bottom-40 left-1/2 h-72 w-[96%] -translate-x-1/2 rounded-[50%] bg-[#00703f]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
          {SNOW.map((f, i) => <span key={i} className="snow-dot" style={{ left: `${f.left}%`, "--s": `${f.size}px`, "--dur": `${f.dur}s`, "--del": `${f.delay}s`, "--dx": `${f.dx}px` } as React.CSSProperties} />)}
        </div>
        <div aria-hidden style={display} className="pointer-events-none absolute inset-x-0 top-[34%] select-none text-center text-[clamp(110px,24vw,300px)] font-bold leading-none tracking-tight text-[#0a9a5d]/70">HO HO HO</div>

        <Star className="left-[14%] top-[24%]" size={46} />
        <Star className="left-[10%] top-[40%]" size={30} />
        <Star className="right-[14%] top-[40%] hidden sm:block" size={48} />
        <Star className="right-[22%] top-[24%]" size={26} />
        <Sparkle className="left-[22%] top-[34%]" size={20} />
        <Sparkle className="left-[11%] top-[58%]" size={22} />
        <Sparkle className="right-[10%] top-[27%]" size={22} />
        <Sparkle className="right-[11%] top-[58%]" size={18} />
        <svg aria-hidden viewBox="0 0 24 24" width="30" height="30" className="absolute left-[19%] top-[43%] -rotate-12"><path fill="#c8282a" d="M7 3c2-1 5 0 6 2 2-1 4 0 4 2l-1 5c0 3-2 5-5 5-3 0-6-2-6-6V8c0-2 0-4 2-5z" /><rect x="6" y="15" width="10" height="4" rx="2" fill="#fffaf0" /></svg>

        <header className="hero-fade relative z-20 flex items-center justify-between px-6 pt-6 sm:px-12 sm:pt-8" style={{ "--d": ".85s" } as React.CSSProperties}>
          <span className="text-[22px] font-bold leading-none text-[#fffaf0] sm:text-[26px]" style={display}>Secret Santa<span className="text-[#f4a95f]">,</span> <i className="font-semibold not-italic text-[#f7c7a0]">Sorted</i></span>
          <nav className="flex items-center gap-2.5" aria-label="Account">
            <button onClick={onJoin} style={mono} className="rounded-full border-2 border-[#fffaf0]/80 px-7 py-2.5 text-base text-[#fffaf0] hover:bg-[#fffaf0]/10 sm:px-9 sm:py-3 sm:text-lg">Join</button>
            <button onClick={onLogin} style={mono} className="rounded-full border-2 border-[#fffaf0] bg-[#fffaf0] px-7 py-2.5 text-base text-[#0a6a40] hover:bg-white sm:px-9 sm:py-3 sm:text-lg">Login</button>
          </nav>
        </header>

        <h1 id="hero-title" className="sr-only">Secret Santa, Sorted</h1>
        <div className="absolute left-1/2 top-[11%] z-10 w-[104%] max-w-none -translate-x-1/2 sm:top-[9%] sm:w-full sm:max-w-[1120px]">
        <svg aria-hidden viewBox="-20 0 1040 560" className="hero-rise w-full overflow-visible" style={{ "--d": ".9s" } as React.CSSProperties}>
          <defs><path id="arc" d="M70 600A430 430 0 0 1 930 600" /></defs>
          <g fill="#fffaf0" style={{ ...display, fontWeight: 600 }} fontSize="142" letterSpacing="1">
            <text textAnchor="middle"><textPath href="#arc" startOffset="26%">Secret</textPath></text>
            <text textAnchor="middle"><textPath href="#arc" startOffset="74%">Santa</textPath></text>
          </g>
        </svg>
        </div>

        <div className="absolute bottom-[17%] left-1/2 z-20 w-[min(70vw,360px)] -translate-x-[44%] sm:bottom-[15%] sm:w-[min(36vw,430px)]">
          <div className="santa-float"><SantaIllustration className="hero-rise w-full" /></div>
        </div>

        <div className="hero-rise absolute inset-x-0 bottom-7 z-30 flex flex-col items-center gap-3 sm:bottom-9" style={{ "--d": "1.3s" } as React.CSSProperties}>
          <button onClick={onStart} style={mono} className="cta-pulse group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-[#9b1c1f] px-12 py-4 text-base text-[#fffaf0] shadow-[0_14px_26px_-14px_#3b0709] transition-colors hover:bg-[#fffaf0] hover:text-[#9b1c1f]"><svg aria-hidden viewBox="0 0 24 24" width="22" height="22" className="absolute left-3 top-1/2 -translate-y-1/2 -translate-x-8 -rotate-12 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100"><path fill="#c8282a" d="M7 3c2-1 5 0 6 2 2-1 4 0 4 2l-1 5c0 3-2 5-5 5-3 0-6-2-6-6V8c0-2 0-4 2-5z" /><rect x="6" y="15" width="10" height="4" rx="2" fill="#e8dcc0" /></svg>Start <ArrowRight size={16} /></button>
        </div>
      </div>
    </section>
  );
}
