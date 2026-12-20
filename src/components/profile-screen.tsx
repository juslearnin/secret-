"use client";

import { useState } from "react";
import { updatePassword, updateUserAttributes } from "aws-amplify/auth";
import { ArrowLeft, CalendarDays, Crown, Gift, KeyRound, LogOut, Mail, Pencil, UserRound, Users } from "lucide-react";
import { createProfile, type Group } from "@/lib/api";
import { passwordSummary, unmetPasswordRules } from "@/lib/password";
import { PasswordField } from "@/components/password-field";

type ProfileScreenProps = {
  username: string;
  email: string;
  token: string;
  userId: string;
  groups: Group[];
  profilePending: boolean;
  onBack: () => void;
  onLogout: () => void;
  onNameSaved: (name: string) => void;
  onOpenGroups: () => void;
  onNotify: (text: string, tone?: "success" | "error" | "info") => void;
  onRetryProfile?: () => void;
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function nextExchange(groups: Group[]) {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = groups
    .filter((g) => g.exchangeDate && g.exchangeDate.slice(0, 10) >= today)
    .sort((a, b) => (a.exchangeDate as string).localeCompare(b.exchangeDate as string));
  return upcoming[0];
}

function cognitoMessage(error: unknown, fallback: string) {
  if (!(error instanceof Error)) return fallback;
  if (error.name === "NotAuthorizedException") return "Your current password is incorrect.";
  if (error.name === "LimitExceededException") return "Too many attempts. Please wait a few minutes and try again.";
  return error.message || fallback;
}

export function ProfileScreen({ username, email, token, groups, profilePending, onBack, onLogout, onNameSaved, onOpenGroups, onNotify, onRetryProfile }: ProfileScreenProps) {
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(username);
  const [nameStatus, setNameStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [savingName, setSavingName] = useState(false);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordAttempted, setPasswordAttempted] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const organising = groups.filter((g) => g.isOrganizer).length;
  const upcoming = nextExchange(groups);

  async function saveName(event: React.FormEvent) {
    event.preventDefault();
    const name = nameDraft.trim();
    if (!name) { setNameStatus({ kind: "error", text: "Display name can't be empty." }); return; }
    if (name === username) { setEditing(false); setNameStatus(null); return; }
    setSavingName(true); setNameStatus(null);
    try {
      await updateUserAttributes({ userAttributes: { name } });
      await createProfile(token, { name, email });
      onNameSaved(name);
      setEditing(false);
      onNotify("Display name updated.", "success");
    } catch (error) {
      setNameStatus({ kind: "error", text: cognitoMessage(error, "Couldn't update your name. Please try again.") });
    } finally { setSavingName(false); }
  }

  async function savePassword(event: React.FormEvent) {
    event.preventDefault();
    setPasswordAttempted(true); setPasswordStatus(null);
    if (!oldPassword) { setPasswordStatus({ kind: "error", text: "Enter your current password." }); return; }
    if (unmetPasswordRules(newPassword).length) { setPasswordStatus({ kind: "error", text: passwordSummary(newPassword) }); return; }
    if (newPassword === oldPassword) { setPasswordStatus({ kind: "error", text: "Your new password must be different from your current one." }); return; }
    setSavingPassword(true);
    try {
      await updatePassword({ oldPassword, newPassword });
      setOldPassword(""); setNewPassword(""); setPasswordAttempted(false);
      onNotify("Password updated. Use it next time you sign in.", "success");
    } catch (error) {
      setPasswordStatus({ kind: "error", text: cognitoMessage(error, "Couldn't update your password. Please try again.") });
    } finally { setSavingPassword(false); }
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-[#56705f] hover:text-[#245543]"><ArrowLeft size={15} /> Back to dashboard</button>

      <section className="mt-6 overflow-hidden rounded-3xl border border-[#e4dac6] bg-[#fffdf7]">
        <div className="h-24 bg-gradient-to-r from-[#245543] via-[#2f6a54] to-[#a34343]" aria-hidden />
        <div className="px-6 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#fffdf7] bg-[#e8eddf] font-serif text-3xl text-[#245543]" aria-hidden>{initials(username)}</div>
            <button onClick={onLogout} className="inline-flex items-center gap-2 rounded-full border border-[#d8c5bd] px-4 py-2 text-sm font-semibold text-[#a34343] hover:bg-[#f8ece8]"><LogOut size={15} /> Sign out</button>
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-[.16em] text-[#a34343]">Your account</p>
          <h1 className="mt-1 font-serif text-4xl">{username}</h1>
          <p className="mt-1 flex items-center gap-2 text-[#68766b]"><Mail size={15} /> {email || "Email not available"}</p>
          {profilePending && <p className="mt-4 rounded-xl border border-[#e4c8be] bg-[#f8ece8] px-4 py-2.5 text-sm text-[#8a3a32]">Your profile setup hasn&apos;t finished yet.{onRetryProfile && <> <button type="button" onClick={onRetryProfile} className="font-semibold underline underline-offset-4">Retry profile setup</button></>}</p>}
        </div>
      </section>

      <section aria-label="Account summary" className="mt-5 grid gap-3 sm:grid-cols-3">
        <ProfileStat icon={<Users size={18} />} label="Exchanges joined" value={String(groups.length)} />
        <ProfileStat icon={<Crown size={18} />} label="Organising" value={String(organising)} />
        <ProfileStat icon={<CalendarDays size={18} />} label="Next exchange" value={upcoming ? new Date(upcoming.exchangeDate!.slice(0, 10) + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "None yet"} hint={upcoming?.name} />
      </section>

      <section className="mt-5 rounded-3xl border border-[#e4dac6] bg-[#fffdf7] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-serif text-2xl"><UserRound size={20} className="text-[#245543]" /> Display name</h2>
          {!editing && <button className="outline-button" onClick={() => { setNameDraft(username); setNameStatus(null); setEditing(true); }}><Pencil size={14} /> Edit</button>}
        </div>
        <p className="mt-1 text-sm text-[#68766b]">This is the name other participants see in your groups.</p>
        {editing ? (
          <form onSubmit={saveName} className="mt-4">
            <label className="field-label !mt-0">Name
              <input value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} maxLength={60} autoFocus autoComplete="name" className="field-input" />
            </label>
            <div className="mt-4 flex gap-2">
              <button disabled={savingName} className="solid-button">{savingName ? "Saving…" : "Save name"}</button>
              <button type="button" disabled={savingName} className="outline-button" onClick={() => { setEditing(false); setNameStatus(null); }}>Cancel</button>
            </div>
          </form>
        ) : <p className="mt-3 text-lg font-medium">{username}</p>}
        {nameStatus && <p role="status" className={`mt-3 text-sm ${nameStatus.kind === "ok" ? "text-[#245543]" : "text-[#a34343]"}`}>{nameStatus.text}</p>}
      </section>

      <section className="mt-5 rounded-3xl border border-[#e4dac6] bg-[#fffdf7] p-6 sm:p-8">
        <h2 className="flex items-center gap-2 font-serif text-2xl"><KeyRound size={20} className="text-[#245543]" /> Password</h2>
        <p className="mt-1 text-sm text-[#68766b]">Choose something you don&apos;t use anywhere else.</p>
        {(
          <form onSubmit={savePassword} noValidate>
            <PasswordField label="Current password" name="oldPassword" value={oldPassword} onChange={setOldPassword} autoComplete="current-password" disabled={savingPassword} />
            <PasswordField label="New password" name="newPassword" value={newPassword} onChange={setNewPassword} autoComplete="new-password" showRules attempted={passwordAttempted} disabled={savingPassword} />
            {passwordStatus && <p role={passwordStatus.kind === "error" ? "alert" : "status"} className={`mt-4 rounded-xl border px-3 py-2 text-sm ${passwordStatus.kind === "ok" ? "border-[#cfdcc9] bg-[#eef3e8] text-[#245543]" : "border-[#e4c8be] bg-[#f8ece8] text-[#8a3a32]"}`}>{passwordStatus.text}</p>}
            <button disabled={savingPassword} className="solid-button mt-5">{savingPassword ? "Updating…" : "Update password"}</button>
          </form>
        )}
      </section>

      <section className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-[#e9eddf] p-6">
        <div className="flex items-start gap-3">
          <Gift size={20} className="mt-0.5 shrink-0 text-[#245543]" />
          <p className="max-w-md text-sm text-[#4d6153]">Wishlists and restrictions are set per group. Open a group to update yours.</p>
        </div>
        <button className="outline-button" onClick={onOpenGroups}><Users size={15} /> View my groups</button>
      </section>
    </div>
  );
}

function ProfileStat({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-[#e4dac6] bg-[#fffdf7] p-4">
      <span className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#778276]">{icon}{label}</span>
      <p className="mt-2 font-serif text-2xl">{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-[#778276]">{hint}</p>}
    </div>
  );
}
