"use client";

import { useState } from "react";
import { LightsGarland } from "@/components/workshop-art";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Copy, Lightbulb, Users } from "lucide-react";
import type { Group } from "@/lib/api";
import { GiftBox } from "@/components/gift-art";

export function formatDrawState(state?: string) {
  switch (state) {
    case "SEALED": return "Drawn · sealed";
    case "REVEALING": return "Revealing";
    case "FROZEN": return "Frozen";
    case "INVALIDATED": return "Needs redraw";
    case "NOT_STARTED":
    default: return "Planning";
  }
}

function parseDate(value?: string) {
  if (!value) return null;
  const parts = value.slice(0, 10).split("-").map(Number);
  if (parts.length === 3 && parts.every(Number.isFinite)) return new Date(parts[0], parts[1] - 1, parts[2]);
  const fallback = new Date(value);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function formatDate(value?: string) {
  const date = parseDate(value);
  return date ? date.toLocaleDateString() : "Date to be decided";
}

/** Whole days from today until the date (negative if past), or null if there is no valid date. */
export function daysUntil(value?: string) {
  const date = parseDate(value);
  if (!date) return null;
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((date.getTime() - start.getTime()) / 86_400_000);
}

export function countdownText(value?: string) {
  const days = daysUntil(value);
  if (days === null) return "Date to be decided";
  if (days > 1) return `${days} days to go`;
  if (days === 1) return "Tomorrow";
  if (days === 0) return "Today";
  return "Exchange date has passed";
}

const AVATAR_TONES = [
  "bg-[#b32428] text-[#fffaf0]",
  "bg-[#2f7660] text-[#fffaf0]",
  "bg-[#fbbb1f] text-[#4a3500]",
  "bg-[#f4a95f] text-[#4a2a00]",
  "bg-[#245543] text-[#fffaf0]",
];

export function Avatar({ name, index = 0, size = "md", ring, delay }: { name: string; index?: number; size?: "sm" | "md" | "lg"; ring?: boolean; delay?: number }) {
  const dim = size === "sm" ? "h-8 w-8 text-xs" : size === "lg" ? "h-12 w-12 text-lg" : "h-10 w-10 text-sm";
  return <span aria-hidden style={delay === undefined ? undefined : ({ "--d": `${delay}ms` } as React.CSSProperties)} className={`grid shrink-0 place-items-center rounded-full font-serif font-semibold ${delay === undefined ? "" : "pop-in"} ${dim} ${AVATAR_TONES[index % AVATAR_TONES.length]} ${ring ? "ring-2 ring-[#fffdf7]" : ""}`}>{(name.trim().charAt(0) || "?").toUpperCase()}</span>;
}

export function StatusChip({ state }: { state?: string }) {
  const tone =
    state === "SEALED" ? "bg-[#d9eee1] text-[#14543a]" :
    state === "REVEALING" ? "bg-[#fde9b8] text-[#6b4a00]" :
    state === "FROZEN" ? "bg-[#dde7f2] text-[#2c4a6b]" :
    state === "INVALIDATED" ? "bg-[#f8d9d6] text-[#8a1f1f]" :
    "bg-[#f5ead0] text-[#6b5320]";
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-ui text-xs font-medium ${tone}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{formatDrawState(state)}</span>;
}

function BannerStar({ className, size = 26 }: { className: string; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} className={`hero-twinkle absolute hidden sm:block ${className}`}>
      <path fill="#f4a95f" stroke="#f4a95f" strokeWidth="1.6" strokeLinejoin="round" d="M12 2.2l2.9 6.2 6.7.8-4.9 4.6 1.3 6.7L12 17.2l-6 3.3 1.3-6.7L2.4 9.2l6.7-.8z" />
    </svg>
  );
}

export function PageBanner({ eyebrow, title, subtitle, back, actions, variant = 0, compact }: {
  eyebrow?: string; title: string; subtitle?: React.ReactNode;
  back?: { label: string; onClick: () => void }; actions?: React.ReactNode; variant?: number; compact?: boolean;
}) {
  const sets = [
    [["#b32428", "#9b1c1f", "#f4c25a", undefined], ["#fbbb1f", "#e6a312", "#b32428", undefined]],
    [["#2f7660", "#245543", "#f4c25a", "#265f4d"], ["#b32428", "#9b1c1f", "#fffaf0", undefined]],
    [["#fbbb1f", "#e6a312", "#b32428", undefined], ["#2f7660", "#245543", "#fffaf0", "#265f4d"]],
  ] as const;
  const [a, b] = sets[variant % sets.length];
  return (
    <section className={`relative overflow-hidden rounded-[32px] bg-[#008a52] px-6 text-[#fffaf0] sm:rounded-[44px] sm:px-10 ${compact ? "py-7" : "py-8 sm:py-10"}`}>
      <div aria-hidden className="absolute -bottom-20 left-1/2 h-40 w-[120%] -translate-x-1/2 rounded-[50%] bg-[#007a49]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {[[8, 5, 9, 0], [19, 4, 11, 2.2], [33, 6, 8, 4.1], [48, 4, 12, 1.3], [61, 5, 9.5, 3.3], [74, 4, 10.5, 0.7], [86, 6, 8.5, 2.8], [95, 4, 11.5, 5]].map(([l, sz, dur, d], i) => <span key={i} className="snow-dot short" style={{ left: `${l}%`, "--s": `${sz}px`, "--dur": `${dur}s`, "--del": `-${d}s` } as React.CSSProperties} />)}
      </div>
      <LightsGarland className="pointer-events-none absolute inset-x-0 top-0 h-7 w-full opacity-90" count={22} />
      <BannerStar className="left-[46%] top-9" size={22} />
      <BannerStar className="right-[30%] top-8" size={30} />
      <div aria-hidden className="pointer-events-none absolute bottom-0 right-6 hidden items-end gap-2 lg:flex sm:right-10">
        <div className="gift-drop"><div className="gift-bob"><GiftBox body={a[0]} lid={a[1]} ribbon={a[2]} stripe={a[3]} className="h-28 w-28 -rotate-6" /></div></div>
        <div className="gift-drop" style={{ "--gd": ".25s" } as React.CSSProperties}><div className="gift-bob" style={{ "--d": "-1.4s" } as React.CSSProperties}><GiftBox body={b[0]} lid={b[1]} ribbon={b[2]} stripe={b[3]} className="mb-3 h-20 w-20 rotate-6" /></div></div>
      </div>
      <div className="relative">
        {back && <button onClick={back.onClick} className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-[#fffaf0]/12 px-3 py-1.5 font-ui text-xs text-[#e4f4ea] hover:bg-[#fffaf0]/20"><ArrowLeft size={13} /> {back.label}</button>}
        {eyebrow && <p className="font-ui text-xs uppercase tracking-[.18em] text-[#f4c25a]">{eyebrow}</p>}
        <h1 className="mt-1.5 max-w-2xl font-serif text-3xl font-semibold leading-tight sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-xl text-base leading-7 text-[#dff3e7]">{subtitle}</p>}
        {actions && <div className="mt-6 flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </section>
  );
}

export function StatTile({ icon, label, value, hint, tone = 0, delay = 0 }: { icon: React.ReactNode; label: string; value: React.ReactNode; hint?: string; tone?: number; delay?: number }) {
  const tones = ["bg-[#f4e1de] text-[#a32428]", "bg-[#dcebe3] text-[#245543]", "bg-[#fdeeba] text-[#8a5a00]"];
  return (
    <div style={{ "--d": `${delay}ms` } as React.CSSProperties} className="rise-in flex items-center gap-4 rounded-[24px] border border-[#e4dac6] bg-[#fffdf7] p-4 transition hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-24px_#485d48]">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tones[tone % tones.length]}`}>{icon}</span>
      <div className="min-w-0">
        <p className="font-ui text-[11px] uppercase tracking-wider text-[#778276]">{label}</p>
        <p className="truncate font-serif text-2xl font-semibold leading-tight text-[#213c31]">{value}</p>
        {hint && <p className="truncate text-xs text-[#778276]">{hint}</p>}
      </div>
    </div>
  );
}

const CARD_TILES = [
  { bg: "bg-[#f4e1de]", gift: ["#b32428", "#9b1c1f", "#f4c25a", undefined] },
  { bg: "bg-[#dcebe3]", gift: ["#2f7660", "#245543", "#f4c25a", "#265f4d"] },
  { bg: "bg-[#fdeeba]", gift: ["#fbbb1f", "#e6a312", "#b32428", undefined] },
] as const;

export function GroupCard({ group, index, onOpen }: { group: Group; index: number; onOpen: () => void }) {
  const tile = CARD_TILES[index % CARD_TILES.length];
  const count = group.participantCount ?? group.participants?.length;
  const people = group.participants ?? [];
  const days = daysUntil(group.exchangeDate);
  return (
    <button onClick={onOpen} style={{ "--d": `${index * 90}ms` } as React.CSSProperties} className="rise-in group flex flex-col rounded-[28px] border border-[#e4dac6] bg-[#fffdf7] p-5 text-left transition hover:-translate-y-1 hover:shadow-[0_22px_40px_-28px_#485d48]">
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-16 w-16 place-items-center rounded-2xl ${tile.bg}`}>
          <GiftBox body={tile.gift[0]} lid={tile.gift[1]} ribbon={tile.gift[2]} stripe={tile.gift[3]} className="h-12 w-12 transition group-hover:-rotate-6 group-hover:scale-110" />
        </span>
        <StatusChip state={group.drawState} />
      </div>
      <h3 className="mt-4 font-serif text-xl font-semibold leading-snug text-[#213c31]">{group.name}</h3>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-[#748076]"><CalendarDays size={14} /> {formatDate(group.exchangeDate)}{days !== null && days >= 0 && <span className="text-[#a34343]"> · {days === 0 ? "today" : `${days}d`}</span>}</p>
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#efe7d6] pt-4">
        <div className="flex items-center">
          {people.length > 0 ? (
            <div className="flex -space-x-2">{people.slice(0, 4).map((p, i) => <Avatar key={p.userId ?? i} name={p.name || p.email || "?"} index={i} size="sm" ring />)}</div>
          ) : <span className="grid h-8 w-8 place-items-center rounded-full bg-[#edf0e7] text-[#56705f]"><Users size={15} /></span>}
          {count != null && <span className="ml-3 text-sm text-[#69766b]">{count} {count === 1 ? "person" : "people"}</span>}
        </div>
        <span className="flex items-center gap-2 font-ui text-sm text-[#245543]">{group.budgetMin != null && group.budgetMax != null ? `$${group.budgetMin}–$${group.budgetMax}` : "Budget TBD"}<ArrowRight size={16} className="text-[#b99551] transition group-hover:translate-x-1" /></span>
      </div>
    </button>
  );
}

export function ActionTile({ icon, label, hint, tone = 0, onClick, delay = 0 }: { icon: React.ReactNode; label: string; hint: string; tone?: number; onClick: () => void; delay?: number }) {
  const tones = ["bg-[#f4e1de] text-[#a32428]", "bg-[#dcebe3] text-[#245543]", "bg-[#fdeeba] text-[#8a5a00]", "bg-[#e6e1f1] text-[#4b3d86]"];
  return (
    <button onClick={onClick} style={{ "--d": `${delay}ms` } as React.CSSProperties} className="rise-in group flex w-full items-center gap-4 rounded-2xl border border-[#e4dac6] bg-[#fffdf7] p-3.5 text-left transition hover:-translate-y-0.5 hover:border-[#245543]/40 hover:shadow-[0_14px_26px_-22px_#485d48]">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tones[tone % tones.length]}`}>{icon}</span>
      <span className="min-w-0 flex-1"><span className="block font-serif text-base font-semibold text-[#213c31]">{label}</span><span className="block truncate text-xs text-[#778276]">{hint}</span></span>
      <ArrowRight size={16} className="shrink-0 text-[#b99551] transition group-hover:translate-x-1" />
    </button>
  );
}

export function InviteCodeCard({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(code); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* clipboard unavailable */ }
  }
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#245543] p-4 text-[#fffaf0]">
      <span aria-hidden className="absolute -right-3 -top-3 h-14 w-14 rounded-full bg-[#fffdf7]/10" />
      <span aria-hidden className="fire-glow pointer-events-none absolute -bottom-10 left-1/2 h-24 w-[120%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,170,60,.55),transparent)]" />
      <span aria-hidden className="absolute right-4 top-4 h-2.5 w-2.5 rounded-full bg-[#245543] ring-2 ring-[#f4c25a]" />
      <p className="font-ui text-[11px] uppercase tracking-wider text-[#f4c25a]">Invite code</p>
      <p className="mt-1 font-ui text-2xl font-medium tracking-[.2em]">{code}</p>
      <button onClick={copy} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#fffaf0] px-3.5 py-1.5 font-ui text-xs font-medium text-[#245543] hover:bg-white">{copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy code</>}</button>
    </div>
  );
}

export function TipCard({ title, tips }: { title: string; tips: string[] }) {
  return (
    <aside className="rounded-[28px] bg-[#e9eddf] p-6">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#fdeeba] text-[#8a5a00]"><Lightbulb size={20} /></span>
      <h2 className="mt-4 font-serif text-xl font-semibold text-[#213c31]">{title}</h2>
      <ul className="mt-3 space-y-3">{tips.map(t => <li key={t} className="flex gap-2.5 text-sm leading-6 text-[#4d6153]"><Check size={15} className="mt-1 shrink-0 text-[#245543]" />{t}</li>)}</ul>
    </aside>
  );
}
