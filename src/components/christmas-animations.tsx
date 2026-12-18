"use client";

import { useEffect, useRef, useState } from "react";
import { Snowflake } from "lucide-react";

export function LandingChristmasAtmosphere() {
  const [trail, setTrail] = useState<{ id: number; x: number; y: number }[]>([]);
  useEffect(() => {
    const move = (event: MouseEvent) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.random() > 0.18) return;
      const id = Date.now() + Math.random();
      setTrail(items => [...items.slice(-7), { id, x: event.clientX, y: event.clientY }]);
      window.setTimeout(() => setTrail(items => items.filter(item => item.id !== id)), 700);
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);
  return <>
    <div className="christmas-scene" aria-hidden="true">
      <div className="scene-lights">{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</div>
      <span className="scene-ornament ornament-one">✦</span><span className="scene-ornament ornament-two">●</span>
      <span className="scene-flake flake-a">❄</span><span className="scene-flake flake-b">❄</span><span className="scene-flake flake-c">❄</span>
      <span className="scene-smoke smoke-a">〰</span><span className="scene-smoke smoke-b">〰</span>
      <span className="scene-star">✦</span><span className="scene-sleigh">🛷</span>
      <span className="scene-tree">🎄<i>✦</i><b>✧</b><em>✦</em></span>
      <span className="scene-globe">❄<i>✦</i></span>
    </div>
    {trail.map(item => <Snowflake key={item.id} className="snow-trail" aria-hidden="true" style={{ left: item.x, top: item.y }} size={14} />)}
  </>;
}

export function SuccessCelebration({ kind, recipient }: { kind: "confetti" | "draw" | "reveal" | null; recipient?: string }) {
  if (!kind) return null;
  return <div className={`success-stage success-${kind}`} role="status" aria-live="polite">
    {kind === "confetti" && <><span className="celebration-label">A little holiday progress! ✦</span>{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</>}
    {kind === "draw" && <div className="draw-ornaments" aria-label="The draw request was accepted"><span>✦</span><span>✧</span><span>✦</span><span>✧</span><b /><b /><b /><small>Draw request sent</small></div>}
    {kind === "reveal" && <div className="name-particles" aria-label="Your private assignment was retrieved successfully">{(recipient || "Your recipient").split("").map((letter, i) => <span key={`${letter}-${i}`} style={{ "--i": i } as React.CSSProperties}>{letter === " " ? " " : letter}</span>)}</div>}
  </div>;
}

export function LoadingSnowflake() { return <Snowflake className="loading-snowflake" size={17} aria-label="Loading" />; }

export function InvitationSeal({ children }: { children: React.ReactNode }) {
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLSpanElement>(null);
  async function openInvitation() {
    setOpened(true);
    try { await navigator.clipboard.writeText(codeRef.current?.textContent || ""); setCopied(true); }
    catch { setCopied(false); }
  }
  return <button type="button" onClick={openInvitation} className={`invitation-seal ${opened ? "seal-opened" : ""}`} aria-label="Open and copy invitation code">
    <span className="seal-envelope" ref={codeRef}>{children}</span><span className="wax-seal">{copied ? "✓" : opened ? "✧" : "✦"}</span>
  </button>;
}

export function WrappedGift({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <button type="button" onClick={() => setOpen(true)} className={`wrapped-gift ${open ? "gift-open" : ""}`} aria-label="Open your gift reveal">
    <span className="gift-lid">✦</span><span className="gift-box">{children}<i /></span>
  </button>;
}

export function StorybookReveal({
  recipient,
  wishlist = [],
  interests = [],
  dislikes = [],
  onBack,
}: {
  recipient: string;
  wishlist?: string[];
  interests?: string[];
  dislikes?: string[];
  onBack: () => void;
}) {
  const [opened, setOpened] = useState(false);
  return <div className={`storybook ${opened ? "storybook-open" : ""}`}>
    <button onClick={onBack} className="mb-6 text-sm text-[#56705f]">← Back to group</button>
    <div className="storybook-page">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-[#a34343]">A secret, just for you</p>
      <h1 className="mt-2 font-serif text-3xl">Your Secret Santa recipient</h1>
      {opened ? <>
        <div className="recipient-name">{recipient}</div>
        {(wishlist.length > 0 || interests.length > 0 || dislikes.length > 0) && (
          <div className="mt-6 space-y-3 rounded-2xl border border-[#e4dac6] bg-[#fffdf7] p-5 text-left text-sm text-[#394d42]">
            {wishlist.length > 0 && <div><p className="text-xs font-bold uppercase tracking-wider text-[#778276]">Gift ideas</p><ul className="mt-1 list-disc pl-5">{wishlist.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
            {interests.length > 0 && <div><p className="text-xs font-bold uppercase tracking-wider text-[#778276]">Interests</p><p className="mt-1">{interests.join(", ")}</p></div>}
            {dislikes.length > 0 && <div><p className="text-xs font-bold uppercase tracking-wider text-[#778276]">Things they dislike</p><p className="mt-1">{dislikes.join(", ")}</p></div>}
          </div>
        )}
      </> : <div className="storybook-open-button"><WrappedGift>Gift</WrappedGift><button type="button" className="font-semibold text-[#245543]" onClick={() => setOpened(true)}>Open your gift</button></div>}
      <p className="mt-4 text-sm text-[#708073]">Only you can see this assignment.</p>
    </div>
  </div>;
}
