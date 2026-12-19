"use client";

import { useState } from "react";
import { Check, LockKeyhole, Users } from "lucide-react";
import type { Group } from "@/lib/api";
import { AuthExpiredError, groupsApi } from "@/lib/api";

export function RestrictionPicker({
  group,
  currentUserId,
  token,
  demo,
  selected,
  setSelected,
  onMessage,
  onExpired,
  onSaved,
}: {
  group: Group;
  currentUserId?: string;
  token: string;
  demo: boolean;
  selected: string[];
  setSelected: (value: string[] | ((current: string[]) => string[])) => void;
  onMessage: (message: string) => void;
  onExpired: () => void;
  onSaved?: () => void | Promise<void>;
}) {
  const locked = ["SEALED", "REVEALING", "FROZEN"].includes(group.drawState || "");
  const people = (group.participants ?? []).filter(
    (person): person is { userId: string; name: string } =>
      Boolean(person.userId) && Boolean(person.name) && person.userId !== currentUserId
  );
  const [saving, setSaving] = useState(false);

  async function save() {
    if (demo) {
      onMessage("Demo preview is read-only; pairing preferences are not saved.");
      return;
    }
    if (locked) {
      onMessage("Restrictions are locked after the draw has started.");
      return;
    }
    setSaving(true);
    try {
      await groupsApi.restrictions(token, group.id, { restrictedUsers: selected });
      onMessage("Your pairing preferences were saved.");
      if (onSaved) await onSaved();
    } catch (error) {
      if (error instanceof AuthExpiredError) onExpired();
      else onMessage(error instanceof Error ? error.message : "Could not save pairing preferences.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="restriction-picker mx-auto mt-5 max-w-xl overflow-hidden rounded-3xl border border-[#e2d7c2] bg-[#fffdf7] shadow-[0_12px_32px_-26px_#304d3c]">
      <div className="flex items-start justify-between gap-4 border-b border-[#eee6d7] px-5 py-5 sm:px-6">
        <div>
          <div className="flex items-center gap-2 text-[#a34343]">
            <Users size={16} />
            <p className="text-xs font-bold uppercase tracking-[.16em]">Pairing preferences</p>
          </div>
          <h2 className="mt-2 font-serif text-2xl text-[#213c31]">Who should you avoid?</h2>
          <p className="mt-1 max-w-sm text-sm leading-5 text-[#68766b]">
            Select anyone you must not be matched with. Restrictions apply in both directions.
          </p>
        </div>
        <span className="rounded-full bg-[#f6eee5] px-3 py-1 text-xs font-semibold text-[#9b4a43]">
          {selected.length} selected
        </span>
      </div>
      <div className="px-5 py-4 sm:px-6">
        {locked && (
          <p className="mb-4 rounded-xl border border-[#e4c8be] bg-[#f8ece8] px-3 py-2 text-xs font-medium text-[#8a3a32]">
            Restrictions are locked because the draw has already started.
          </p>
        )}
        {people.length ? (
          <div className="divide-y divide-[#eee7d9]">
            {people.map((person) => {
              const checked = selected.includes(person.userId);
              return (
                <label
                  key={person.userId}
                  className={`flex items-center justify-between gap-3 py-3 text-sm transition ${locked ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${checked ? "text-[#245543]" : "text-[#45594c]"}`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-serif ${checked ? "bg-[#245543] text-white" : "bg-[#edf0e7] text-[#56705f]"}`}
                    >
                      {person.name.trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="truncate font-medium">{person.name}</span>
                  </span>
                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${checked ? "border-[#245543] bg-[#245543] text-white" : "border-[#cfc5b3] bg-white text-transparent"}`}
                  >
                    <Check size={13} />
                  </span>
                  <input
                    className="sr-only"
                    type="checkbox"
                    disabled={locked}
                    checked={checked}
                    onChange={(event) =>
                      setSelected((current) =>
                        event.target.checked
                          ? [...current, person.userId]
                          : current.filter((item) => item !== person.userId)
                      )
                    }
                  />
                </label>
              );
            })}
          </div>
        ) : (
          <p className="rounded-2xl bg-[#f7f3e8] p-4 text-sm leading-6 text-[#68766b]">
            No other active participants are available in this group yet.
          </p>
        )}
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#f5f2e9] px-3 py-2.5 text-xs leading-5 text-[#647166]">
          <LockKeyhole className="mt-0.5 shrink-0 text-[#68806b]" size={14} />
          <p>
            Your choices are submitted as your own private restrictions. If these rules make a valid draw impossible, the organiser must resolve them before drawing.
          </p>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="text-sm font-medium text-[#67766a] underline underline-offset-4 disabled:opacity-40"
            onClick={() => setSelected([])}
            disabled={!selected.length || locked}
          >
            Clear selection
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || locked || people.length === 0}
            className="solid-button disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save preferences"}
          </button>
        </div>
      </div>
    </section>
  );
}

export function PrivacyGuidance({ demo }: { demo: boolean }) {
  return (
    <aside className="mx-auto mt-8 max-w-6xl px-5">
      <div className="rounded-2xl border border-[#d9cfbb] bg-[#fffdf7] px-5 py-4 text-sm leading-6 text-[#59685d]">
        <strong className="text-[#245543]">Privacy & fairness.</strong> Wishlists and pairing preferences are private to the signed-in participant. Each recipient is fetched through their own assignment view; this screen never requests the full draw. A late dropout or impossible set of restrictions must be resolved by the organizer/backend before the draw can continue—this interface does not calculate or reveal replacement assignments.
        {demo && <span className="ml-1 font-semibold text-[#a34343]"> Demo mode never saves or reveals real data.</span>}
      </div>
    </aside>
  );
}
