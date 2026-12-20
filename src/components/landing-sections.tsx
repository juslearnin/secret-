"use client";

import { ChevronDown } from "lucide-react";
import { Reveal } from "@/components/motion";

const FAQ = [
  { q: "How do I invite people?", a: "Create a group, then share the invite code from the group page. Everyone enters it under “Join a group”." },
  { q: "Who sees my wishlist?", a: "Your wishlist is private until the draw reveals it to your Secret Santa." },
  { q: "Can I change things after the draw?", a: "No. Wishlists, restrictions and group settings lock once the draw starts." },
  { q: "What if a valid draw isn't possible?", a: "If everyone's restrictions make a valid draw impossible, the organiser is told so they can adjust restrictions or participants and draw again." },
];

export function FaqSection() {
  return (
    <section className="relative z-10 border-t border-[#e6ddca] bg-[#fffdf7]">
      <div className="mx-auto max-w-3xl px-5 py-16">
        <Reveal><p className="text-center text-xs font-bold uppercase tracking-[.2em] text-[#a34343]">Good to know</p><h2 className="mt-3 text-center font-serif text-4xl font-semibold">Quick answers</h2></Reveal>
        <div className="mt-8 space-y-3">
          {FAQ.map((item, i) => (
            <Reveal key={item.q} delay={i * 80}>
              <details className="faq rounded-2xl border border-[#e4dac6] bg-[#fbf8f0] px-5 py-4 transition hover:border-[#245543]/40">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-lg font-semibold [&::-webkit-details-marker]:hidden">{item.q}<ChevronDown size={18} className="faq-chev shrink-0 text-[#245543] transition-transform duration-300" /></summary>
                <p className="faq-body mt-3 leading-7 text-[#5c6b60]">{item.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
