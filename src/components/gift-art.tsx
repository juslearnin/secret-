"use client";

import { useId } from "react";
import { LightsGarland } from "@/components/workshop-art";
import { ArrowRight } from "lucide-react";

type GiftBoxProps = { body: string; lid: string; ribbon: string; stripe?: string; className?: string };

/** A flat gift box with a ribbon and bow, drawn in a 120x120 box so it can be nested or used alone. */
export function GiftBox({ body, lid, ribbon, stripe, className }: GiftBoxProps) {
  const id = useId();
  return (
    <svg aria-hidden viewBox="0 0 120 120" className={className}>
      {stripe && <defs><pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill={body} /><rect width="7" height="16" fill={stripe} /></pattern></defs>}
      <rect x="14" y="48" width="92" height="64" rx="9" fill={stripe ? `url(#${id})` : body} />
      <rect x="8" y="34" width="104" height="22" rx="7" fill={lid} />
      <rect x="52" y="34" width="16" height="78" fill={ribbon} />
      <ellipse cx="42" cy="26" rx="19" ry="11" transform="rotate(-24 42 26)" fill="none" stroke={ribbon} strokeWidth="9" />
      <ellipse cx="78" cy="26" rx="19" ry="11" transform="rotate(24 78 26)" fill="none" stroke={ribbon} strokeWidth="9" />
      <circle cx="60" cy="32" r="9" fill={ribbon} />
    </svg>
  );
}

function Spark({ x, y, s = 1, fill = "#fffaf0" }: { x: number; y: number; s?: number; fill?: string }) {
  return <path className="hero-twinkle" style={{ "--d": `${(x % 5) * 0.4}s` } as React.CSSProperties} transform={`translate(${x} ${y}) scale(${s})`} fill={fill} d="M0-12c.8 8 3.2 10.4 12 12-8.8 1.6-11.2 4-12 12-.8-8-3.2-10.4-12-12 8.8-1.6 11.2-4 12-12z" />;
}

/** Hero illustration for the intro section: a pile of gifts on a soft round backdrop. */
export function GiftStack({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="santa-float">
        <svg aria-hidden viewBox="0 0 380 340" className="mx-auto w-full max-w-[420px]">
          <circle cx="190" cy="176" r="150" fill="#eee7d7" />
          <circle cx="190" cy="176" r="132" fill="none" stroke="#d3c5a8" />
          <ellipse cx="190" cy="300" rx="138" ry="14" fill="#485d48" opacity=".14" />
          <g className="gift-drop-svg" style={{ animationDelay: "0s" }}><svg x="40" y="150" width="170" height="170" viewBox="0 0 120 120"><GiftSvgBody body="#b32428" lid="#9b1c1f" ribbon="#f4c25a" /></svg></g>
          <g className="gift-drop-svg" style={{ animationDelay: ".25s" }}><svg x="170" y="190" width="150" height="150" viewBox="0 0 120 120"><GiftSvgBody body="#2f7660" lid="#245543" ribbon="#fffaf0" stripe="#265f4d" /></svg></g>
          <g className="gift-drop-svg" style={{ animationDelay: ".5s" }}><svg x="118" y="60" width="116" height="116" viewBox="0 0 120 120"><GiftSvgBody body="#fbbb1f" lid="#e6a312" ribbon="#b32428" /></svg></g>
          <Spark x={46} y={96} s={1.2} fill="#f4a95f" />
          <Spark x={330} y={110} s={1.4} fill="#f4a95f" />
          <Spark x={300} y={60} s={.9} />
          <Spark x={80} y={52} s={.8} fill="#b99551" />
          <Spark x={340} y={230} s={.8} fill="#b99551" />
        </svg>
      </div>
    </div>
  );
}

// Inner drawing shared with GiftBox, without the outer <svg> so it can be nested inside another SVG.
function GiftSvgBody({ body, lid, ribbon, stripe }: { body: string; lid: string; ribbon: string; stripe?: string }) {
  const id = useId();
  return (
    <>
      {stripe && <defs><pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill={body} /><rect width="7" height="16" fill={stripe} /></pattern></defs>}
      <rect x="14" y="48" width="92" height="64" rx="9" fill={stripe ? `url(#${id})` : body} />
      <rect x="8" y="34" width="104" height="22" rx="7" fill={lid} />
      <rect x="52" y="34" width="16" height="78" fill={ribbon} />
      <ellipse cx="42" cy="26" rx="19" ry="11" transform="rotate(-24 42 26)" fill="none" stroke={ribbon} strokeWidth="9" />
      <ellipse cx="78" cy="26" rx="19" ry="11" transform="rotate(24 78 26)" fill="none" stroke={ribbon} strokeWidth="9" />
      <circle cx="60" cy="32" r="9" fill={ribbon} />
    </>
  );
}

export function LandingCta({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative z-10 bg-[#f7f3e8] px-5 pb-16 pt-6">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-[#008a52] px-6 py-14 text-center text-[#fffaf0] sm:rounded-[48px] sm:py-16">
        <LightsGarland className="pointer-events-none absolute inset-x-0 top-0 h-8 w-full" count={26} />
        <div aria-hidden className="absolute -bottom-20 left-1/2 h-48 w-[110%] -translate-x-1/2 rounded-[50%] bg-[#007a49]" />
        <GiftBox body="#b32428" lid="#9b1c1f" ribbon="#f4c25a" className="absolute -bottom-3 left-4 hidden w-28 -rotate-6 sm:block md:left-12 md:w-36" />
        <GiftBox body="#fbbb1f" lid="#e6a312" ribbon="#b32428" className="absolute -bottom-2 right-4 hidden w-24 rotate-6 sm:block md:right-12 md:w-32" />
        <svg aria-hidden viewBox="0 0 24 24" width="34" height="34" className="hero-twinkle absolute left-[18%] top-8"><path fill="#f4a95f" stroke="#f4a95f" strokeWidth="1.6" strokeLinejoin="round" d="M12 2.2l2.9 6.2 6.7.8-4.9 4.6 1.3 6.7L12 17.2l-6 3.3 1.3-6.7L2.4 9.2l6.7-.8z" /></svg>
        <svg aria-hidden viewBox="0 0 24 24" width="26" height="26" className="hero-twinkle absolute right-[16%] top-10" style={{ "--d": ".8s" } as React.CSSProperties}><path fill="#f4a95f" stroke="#f4a95f" strokeWidth="1.6" strokeLinejoin="round" d="M12 2.2l2.9 6.2 6.7.8-4.9 4.6 1.3 6.7L12 17.2l-6 3.3 1.3-6.7L2.4 9.2l6.7-.8z" /></svg>
        <div className="relative">
          <h2 className="mx-auto max-w-xl font-serif text-4xl font-semibold leading-tight sm:text-5xl">Ready to sort your Secret Santa?</h2>
          <p className="mx-auto mt-4 max-w-md font-ui text-sm leading-6 text-[#e4f4ea]">Create a group, share the code, and let the elves handle the draw.</p>
          <button onClick={onStart} className="solid-button mt-8 px-10 py-4 text-base shadow-[0_14px_26px_-14px_#3b0709]">Start your exchange <ArrowRight size={16} /></button>
        </div>
      </div>
    </section>
  );
}
