// Drawn (SVG/CSS) pieces inspired by a toy-workshop look: moonlit cabin, string lights, candy-stripe conveyor belt.

const LIGHT_COLORS = ["#ff5a4d", "#ffd23f", "#4fd18b", "#6ec3ff"];

/** A sagging string of twinkling bulbs. */
export function LightsGarland({ count = 14, className = "" }: { count?: number; className?: string }) {
  const bulbs = Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    // Delay grows along the string so the glow travels from one end to the other, like the lights in the workshop.
    return { x: 10 + t * 380, y: 8 + Math.sin(t * Math.PI) * 14, c: LIGHT_COLORS[i % LIGHT_COLORS.length], d: i * 0.16 };
  });
  return (
    <svg aria-hidden viewBox="0 0 400 40" preserveAspectRatio="none" className={className}>
      <path d="M0 6 Q200 44 400 6" fill="none" stroke="#1e3a2c" strokeOpacity=".55" strokeWidth="1.5" />
      {bulbs.map((b, i) => (
        <g key={i} className="bulb" style={{ animationDelay: `${b.d}s` }}>
          <ellipse cx={b.x} cy={b.y + 7} rx="9" ry="11" fill={b.c} opacity=".22" />
          <rect x={b.x - 1.5} y={b.y - 1} width="3" height="4" rx="1" fill="#1e3a2c" opacity=".7" />
          <ellipse cx={b.x} cy={b.y + 7} rx="4.2" ry="5.6" fill={b.c} />
        </g>
      ))}
    </svg>
  );
}

/** Red/white candy-cane stripe, optionally scrolling like a conveyor belt. */
export function CandyStripe({ className = "", moving = false }: { className?: string; moving?: boolean }) {
  return <div aria-hidden className={`${moving ? "candy-belt" : "candy-static"} ${className}`} />;
}

/** Moonlit snowy cabin with glowing windows, falling snow and twinkling stars. */
export function NightScene({ className = "" }: { className?: string }) {
  const stars = [[30, 22, 1.4], [78, 46, 1], [128, 18, 1.6], [190, 40, 1], [250, 16, 1.4], [300, 50, 1], [352, 24, 1.6], [400, 12, 1], [452, 44, 1.4], [520, 20, 1], [560, 52, 1.4]];
  const flakes = [[40, 0.0, 6.5], [110, 1.4, 8], [170, 0.6, 7], [240, 2.2, 6], [300, 0.9, 9], [360, 1.8, 7], [430, 0.3, 8.5], [500, 2.6, 6.5], [540, 1.1, 7.5]];
  return (
    <svg aria-hidden viewBox="0 0 600 200" preserveAspectRatio="xMidYMid slice" className={className}>
      <defs>
        <linearGradient id="ns-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#141f3f" /><stop offset="1" stopColor="#3b3a78" /></linearGradient>
        <radialGradient id="ns-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffe9a8" stopOpacity=".9" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="600" height="200" fill="url(#ns-sky)" />
      <g className="ken-burns">
      {stars.map(([x, y, r], i) => <circle key={i} className="star-tw" style={{ animationDelay: `${(i % 6) * 0.45}s` }} cx={x} cy={y} r={r} fill="#fff6d6" />)}
      <circle cx="96" cy="48" r="34" fill="url(#ns-glow)" />
      <circle cx="96" cy="48" r="15" fill="#f6efd2" />
      <circle cx="91" cy="44" r="3" fill="#e3dab6" /><circle cx="101" cy="53" r="2.2" fill="#e3dab6" />
      <path d="M0 150 Q120 108 250 142 T520 128 T600 140 V200 H0Z" fill="#4d5192" />
      {/* pines */}
      {[[420, 126, 1], [452, 134, .8], [60, 140, .9], [26, 148, .7]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0 -46 L-16 -10 H16Z M0 -30 L-20 6 H20Z M0 -14 L-24 22 H24Z" fill="#23483f" />
          <path d="M0 -46 L-7 -32 H7Z M0 -30 L-9 -16 H9Z M0 -14 L-11 0 H11Z" fill="#eef3fb" />
        </g>
      ))}
      {/* cabin */}
      <g transform="translate(230 70)">
        <rect x="0" y="34" width="150" height="62" fill="#8c3d34" />
        <rect x="0" y="34" width="150" height="62" fill="url(#ns-wood)" opacity=".0" />
        <path d="M-10 38 L75 -6 L160 38Z" fill="#f4f7ff" />
        <path d="M-10 38 L75 -6 L160 38" fill="none" stroke="#d8def0" strokeWidth="2" />
        <rect x="108" y="0" width="16" height="22" fill="#6a2f29" /><rect x="105" y="-4" width="22" height="8" rx="3" fill="#f4f7ff" />
        {[0, 1.3, 2.6].map((d) => <circle key={d} className="smoke" style={{ animationDelay: `${d}s` }} cx="116" cy="-8" r="5" fill="#e9edf8" />)}
        {[[22, 52], [62, 52], [102, 52]].map(([x, y], i) => (
          <g key={i} className="window-glow" style={{ animationDelay: `${i * 0.6}s` }}>
            <rect x={x} y={y} width="26" height="30" rx="3" fill="#ffd36e" />
            <path d={`M${x + 13} ${y}V${y + 30}M${x} ${y + 15}H${x + 26}`} stroke="#b9712a" strokeWidth="2" />
          </g>
        ))}
        <rect x="64" y="-16" width="22" height="3" fill="#2a1c1a" opacity=".0" />
        <path d="M-8 40 Q10 52 30 42 T75 42 T120 42 T158 40" fill="none" stroke="#ffd23f" strokeWidth="1.6" strokeDasharray="1 7" strokeLinecap="round" className="bulb" />
      </g>
      <path d="M0 168 Q150 150 300 166 T600 160 V200 H0Z" fill="#eef3fb" />
      <path d="M0 184 Q180 170 340 182 T600 178 V200 H0Z" fill="#dfe7f5" />
      </g>
      {flakes.map(([x, d, dur], i) => <circle key={i} className="flake" style={{ animationDelay: `${d}s`, animationDuration: `${dur}s` }} cx={x} cy="-4" r={i % 3 === 0 ? 2.4 : 1.7} fill="#fff" />)}
    </svg>
  );
}

/** Gift-wrapping conveyor: candy-stripe belt, boxes riding along, a wrapping arm tying a bow. */
export function ConveyorScene({ className = "" }: { className?: string }) {
  const boxes = [
    { c: "#c8282a", l: "#9b1c1f", r: "#f4c25a", d: "0s" },
    { c: "#2f7660", l: "#245543", r: "#fffaf0", d: "-2.6s" },
    { c: "#fbbb1f", l: "#e6a312", r: "#c8282a", d: "-5.2s" },
  ];
  return (
    <svg aria-hidden viewBox="0 0 400 240" className={className}>
      <defs>
        <pattern id="cv-stripe" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="28" height="28" fill="#fffaf0" /><rect width="14" height="28" fill="#d92b2b" />
        </pattern>
        <clipPath id="cv-clip"><rect x="14" y="170" width="372" height="26" rx="13" /></clipPath>
      </defs>
      <rect x="0" y="0" width="400" height="240" rx="26" fill="#fbf3dc" />
      <circle cx="338" cy="46" r="26" fill="#fffaf0" /><circle cx="338" cy="46" r="10" fill="#e6dbbd" />
      <path d="M20 40 H320" stroke="#e6dbbd" strokeWidth="6" strokeLinecap="round" />
      {/* belt */}
      <g clipPath="url(#cv-clip)"><g className="belt-move"><rect x="-60" y="170" width="520" height="26" fill="url(#cv-stripe)" /></g></g>
      <rect x="14" y="170" width="372" height="26" rx="13" fill="none" stroke="#9b1c1f" strokeWidth="3" />
      <rect x="40" y="198" width="14" height="34" rx="4" fill="#d6c9a6" /><rect x="346" y="198" width="14" height="34" rx="4" fill="#d6c9a6" />
      {/* boxes riding the belt */}
      {boxes.map((b, i) => (
        <g key={i} className="belt-box" style={{ animationDelay: b.d }}>
          <g className="belt-hop" style={{ animationDelay: b.d }}>
            <rect x="0" y="132" width="40" height="38" rx="5" fill={b.c} />
            <rect x="-3" y="124" width="46" height="13" rx="4" fill={b.l} />
            <rect x="17" y="124" width="6" height="46" fill={b.r} />
            <path d="M20 124 C8 108 -2 118 10 124 M20 124 C32 108 42 118 30 124" fill="none" stroke={b.r} strokeWidth="5" strokeLinecap="round" />
          </g>
        </g>
      ))}
      {/* glitter that pops each time the arm drops its ribbon */}
      {[[196, 118, 0], [226, 126, .12], [176, 128, .24], [214, 108, .36]].map(([x, y, d], i) => (
        <path key={i} className="glitter" style={{ animationDelay: `${d}s` }} d={`M${x} ${y - 7}l1.8 5.2 5.2 1.8-5.2 1.8L${x} ${y + 7}l-1.8-5.2-5.2-1.8 5.2-1.8z`} fill="#f4a95f" />
      ))}
      {/* wrapping arm */}
      <g className="arm-wrap">
        <rect x="186" y="0" width="12" height="52" fill="#b9ad8b" />
        <rect x="178" y="48" width="28" height="12" rx="5" fill="#8f845f" />
        <path d="M192 60 V92" stroke="#b9ad8b" strokeWidth="8" strokeLinecap="round" />
        <path d="M184 100 L192 90 L200 100" fill="none" stroke="#8f845f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Amber LED sign with scrolling text, like the "MERRY CHRISTMAS" board above Santa's workbench. */
export function LedSign({ text, className = "" }: { text: string; className?: string }) {
  const line = `${text}   •   `;
  return (
    <div aria-hidden className={`relative overflow-hidden rounded-xl border-2 border-[#3a2a20] bg-[#1b1410] py-2 shadow-[inset_0_2px_8px_rgba(0,0,0,.6)] ${className}`}>
      <div className="led-scroll flex w-max whitespace-nowrap font-ui text-sm font-medium uppercase tracking-[.28em] text-[#ffb347] [text-shadow:0_0_8px_rgba(255,170,60,.85)]">
        <span>{line.repeat(4)}</span><span>{line.repeat(4)}</span>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(0,0,0,.35)_1px,transparent_1.4px)] bg-[length:4px_4px]" />
    </div>
  );
}
