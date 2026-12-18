"use client";

import { useState } from "react";
import type { Group } from "@/lib/api";
import { groupsApi } from "@/lib/api";

export function RestrictionPicker({ group, token, demo, onMessage }: { group: Group; token: string; demo: boolean; onMessage: (message: string) => void }) {
  const people = (group.participants ?? []).map((person) => person.name).filter((name): name is string => Boolean(name));
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (demo) { onMessage("Demo preview is read-only; pairing preferences are not saved."); return; }
    setSaving(true);
    try {
      await groupsApi.restrictions(token, group.id, { restrictions: selected });
      onMessage("Your pairing preferences were submitted.");
    } catch (error) {
      onMessage(error instanceof Error ? error.message : "Could not save pairing preferences.");
    } finally { setSaving(false); }
  }

  return <section className="mt-6 rounded-2xl border border-[#e4dac6] bg-[#fffdf7] p-5">
    <p className="text-xs font-bold uppercase tracking-[.16em] text-[#a34343]">Pairing preferences</p>
    <h2 className="mt-1 font-serif text-xl">People you should not draw</h2>
    <p className="mt-2 text-sm leading-6 text-[#68766b]">These choices are private to your account. Only choose people who are part of this group. The organiser should resolve any impossible draw before starting.</p>
    {people.length ? <div className="mt-4 grid gap-2 sm:grid-cols-2">{people.map(name => <label key={name} className="flex items-center gap-3 rounded-xl border border-[#ece4d5] p-3 text-sm"><input type="checkbox" checked={selected.includes(name)} onChange={event => setSelected(current => event.target.checked ? [...current, name] : current.filter(item => item !== name))} />{name}</label>)}</div> : <p className="mt-3 rounded-xl bg-[#f7f3e8] p-3 text-sm text-[#68766b]">The participant list is unavailable, so pair-specific choices cannot be displayed. The current restriction form below remains available.</p>}
    <button onClick={save} disabled={saving || people.length === 0} className="solid-button mt-4 disabled:opacity-50">{saving ? "Saving…" : "Save pairing preferences"}</button>
  </section>;
}

export function PrivacyGuidance({ demo }: { demo: boolean }) {
  return <aside className="mx-auto mt-8 max-w-6xl px-5"><div className="rounded-2xl border border-[#d9cfbb] bg-[#fffdf7] px-5 py-4 text-sm leading-6 text-[#59685d]"><strong className="text-[#245543]">Privacy & fairness.</strong> Wishlists and pairing preferences are intended for the signed-in participant only. Each recipient is fetched through their own assignment view; this screen never requests the full draw. A late dropout or impossible set of restrictions must be resolved by the organizer/backend before the draw can continue—this interface does not calculate or reveal replacement assignments.{demo && <span className="ml-1 font-semibold text-[#a34343]"> Demo mode never saves or reveals real data.</span>}</div></aside>;
}
