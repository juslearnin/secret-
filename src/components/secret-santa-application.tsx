"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Amplify } from "aws-amplify";
import { signIn, signOut, signUp, confirmSignUp, resetPassword, confirmResetPassword, fetchAuthSession, getCurrentUser, fetchUserAttributes } from "aws-amplify/auth";
import { CalendarDays, Gift, Leaf, LogOut, Plus, Users, Snowflake, ArrowRight, Sparkles, X, Crown, Settings, Ban } from "lucide-react";
import { AuthExpiredError, createProfile, groupsApi, type Group, type Assignment } from "@/lib/api";
import { RestrictionPicker } from "@/components/restriction-picker";
import { PasswordField } from "@/components/password-field";
import { ProfileScreen } from "@/components/profile-screen";
import { LandingHero } from "@/components/landing-hero";
import { DrawLoadingScreen } from "@/components/draw-loading";
import { GiftBox, GiftStack, LandingCta } from "@/components/gift-art";
import { CountUp, Reveal, useScrolled } from "@/components/motion";
import { FaqSection } from "@/components/landing-sections";
import { ActionTile, Avatar, GroupCard, InviteCodeCard, PageBanner, StatTile, StatusChip, TipCard, countdownText, daysUntil, formatDate } from "@/components/page-chrome";
import { Toast, type ToastData, type ToastTone } from "@/components/toast";
import { ConfirmDialog, type ConfirmRequest } from "@/components/confirm-dialog";
import { NightScene, LightsGarland } from "@/components/workshop-art";
import { passwordSummary, unmetPasswordRules } from "@/lib/password";
import { LandingChristmasAtmosphere, LoadingSnowflake, StorybookReveal, SuccessCelebration } from "@/components/christmas-animations";

const region = process.env.NEXT_PUBLIC_COGNITO_REGION;
const userPoolId = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID;
const userPoolClientId = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;
if (typeof window !== "undefined" && userPoolId && userPoolClientId) {
  Amplify.configure({ Auth: { Cognito: { userPoolId, userPoolClientId } } });
}

type Mode = "home" | "dashboard" | "create" | "join" | "detail" | "wishlist" | "restrictions" | "settings" | "assignment" | "profile";

const PENDING_NAME_KEY = "sss_pending_profile_name";
const PENDING_PROFILE_KEY = "sss_pending_profile";
const FLASH_KEY = "sss_flash_toast";

function isPasswordPolicyError(error: unknown) {
  if (!(error instanceof Error)) return false;
  const name = (error as Error & { name: string }).name.toLowerCase();
  const message = error.message.toLowerCase();
  return name.includes("invalidpassword") || name.includes("passwordpolicy") ||
    (message.includes("password") && /(policy|complex|length|character|uppercase|lowercase|number|symbol|invalid|weak)/.test(message));
}

function cognitoErrorName(error: unknown) {
  return error instanceof Error ? (error as Error & { name: string }).name : "";
}

export function SecretSantaApplication({ protectedRoute = false }: { protectedRoute?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(protectedRoute ? "dashboard" : "home");
  const [sessionReady, setSessionReady] = useState(false);
  const [user, setUser] = useState("");
  const [userId, setUserId] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [token, setToken] = useState("");
  const [rawGroups, setGroups] = useState<Group[]>([]);
  // Older API responses don't flag the organiser on list items, so fall back to comparing ids.
  const groups = rawGroups.map(g => g.isOrganizer === undefined ? { ...g, isOrganizer: Boolean(userId) && g.organizerId === userId } : g);
  const [selected, setSelected] = useState<Group | null>(null);
  const [busy, setBusy] = useState(false);
  const actionLock = useRef(false);
  const restoreStarted = useRef(false);
  const groupRequestId = useRef(0);
  const activeGroupId = useRef<string | null>(null);
  const authSessionId = useRef(0);
  const [toast, setToast] = useState<(Omit<ToastData, "action"> & { retry?: boolean }) | null>(null);
  const toastSeq = useRef(0);
  const dismissToast = useCallback(() => setToast(null), []);
  function notify(text: string, tone: ToastTone = "info", retry = false) {
    setToast({ id: ++toastSeq.current, text, tone, retry });
  }
  const [authMode, setAuthMode] = useState<"login" | "signup" | "verify" | "forgot" | "reset" | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authError, setAuthError] = useState("");
  const [authFieldError, setAuthFieldError] = useState("");
  const [authNameError, setAuthNameError] = useState("");
  const [authCodeError, setAuthCodeError] = useState("");
  const [authInfo, setAuthInfo] = useState("");
  const [passwordAttempted, setPasswordAttempted] = useState(false);
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [profileRetry, setProfileRetry] = useState<{ userId: string; name: string } | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [effect, setEffect] = useState<"confetti" | "draw" | "reveal" | null>(null);
  const [wishlist, setWishlist] = useState({ items: "", interests: "", dislikes: "" });
  const [restrictionDraft, setRestrictionDraft] = useState<string[]>([]);
  const [dropoutTarget, setDropoutTarget] = useState("");
  const [transferTarget, setTransferTarget] = useState("");
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const ask = (message: string, onYes: () => void, opts: { title?: string; confirmLabel?: string; danger?: boolean } = {}) => setConfirmRequest({ message, ...opts, onConfirm: () => { setConfirmRequest(null); onYes(); } });
  const [dropoutReason, setDropoutReason] = useState("");

  function hydrateFromGroup(group: Group) {
    setWishlist({
      items: (group.myData?.wishlist ?? []).join("\n"),
      interests: (group.myData?.interests ?? []).join(", "),
      dislikes: (group.myData?.dislikes ?? []).join(", "),
    });
    setRestrictionDraft(group.myData?.restrictions ?? []);
    setDropoutTarget("");
    setTransferTarget("");
    setDropoutReason("");
  }

  useEffect(() => { if (!restoreStarted.current) { restoreStarted.current = true; void restore(); } }, []);
  // A toast raised just before a route change (e.g. signing out of /app) is carried across the navigation.
  useEffect(() => {
    const raw = window.sessionStorage.getItem(FLASH_KEY);
    if (!raw) return;
    window.sessionStorage.removeItem(FLASH_KEY);
    try { const flash = JSON.parse(raw) as { text: string; tone: ToastTone }; notify(flash.text, flash.tone); } catch { /* ignore */ }
  }, []);
  useEffect(() => { if (user && authMode) setAuthMode(null); }, [user, authMode]);
  useEffect(() => {
    if (sessionReady && protectedRoute && !user) router.replace("/");
    if (sessionReady && !user && mode !== "home") { setMode("home"); openAuth("login"); }
  }, [user, mode, protectedRoute, router, sessionReady]);
  useEffect(() => {
    if (mode === "assignment" && assignment) {
      setEffect("reveal");
      const timer = window.setTimeout(() => setEffect(null), 2200);
      return () => window.clearTimeout(timer);
    }
  }, [mode, assignment]);
  async function restore() {
    try {
      const current = await getCurrentUser();
      const session = await fetchAuthSession();
      const jwt = session.tokens?.accessToken?.toString();
      if (!jwt) return;
      if (!protectedRoute) { router.replace("/app"); return; }
      const attributes = await fetchUserAttributes().catch(() => ({ email: "", name: "" }));
      setUser(attributes.name || attributes.email || current.username);
      setUserId(current.userId);
      setProfileName(attributes.name || (attributes.email ? attributes.email.split("@")[0] : current.username));
      setProfileEmail(attributes.email || "");
      setToken(jwt);
      setMode("dashboard");
      setSessionReady(true);
      const pendingProfileRaw = typeof window !== "undefined" ? window.sessionStorage.getItem(PENDING_PROFILE_KEY) : null;
      let pendingProfile: { userId: string; name: string } | null = null;
      if (pendingProfileRaw) {
        try {
          const profile = JSON.parse(pendingProfileRaw) as { userId?: unknown; name?: unknown };
          if (profile.userId !== current.userId || typeof profile.name !== "string") {
            window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
            window.sessionStorage.removeItem(PENDING_NAME_KEY);
          } else {
            pendingProfile = { userId: current.userId, name: profile.name };
            const attributes = await fetchUserAttributes().catch(() => ({ email: "" }));
            const email = attributes.email || current.username;
            await createProfile(jwt, { name: profile.name, email });
            window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
            window.sessionStorage.removeItem(PENDING_NAME_KEY);
          }
        } catch {
          if (pendingProfile) setProfileRetry({ userId: current.userId, name: pendingProfile.name });
          else {
            window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
            window.sessionStorage.removeItem(PENDING_NAME_KEY);
          }
        }
      }
      await loadGroups(jwt);
      if (pendingProfile && window.sessionStorage.getItem(PENDING_PROFILE_KEY)) {
        notify("Your account is signed in, but profile setup is still pending.", "info", true);
      }
    } catch { /* no active Cognito session */ }
    finally { setSessionReady(true); }
  }

  async function loadGroups(jwt = token) {
    setBusy(true);
    try { const result = await groupsApi.list(jwt); setGroups(result.groups || []); }
    catch (e) { reportError(e); }
    finally { setBusy(false); }
  }

  async function refreshSelected(groupId: string, jwt = token) {
    if (activeGroupId.current !== groupId) return;
    const requestId = groupRequestId.current;
    try {
      const details = await groupsApi.get(jwt, groupId);
      if (requestId !== groupRequestId.current || activeGroupId.current !== groupId) return;
      setSelected(details);
    } catch (error) {
      if (requestId === groupRequestId.current && activeGroupId.current === groupId) reportError(error);
    }
  }

  function resetAuthFeedback() {
    setAuthError(""); setAuthInfo(""); setAuthFieldError(""); setAuthNameError(""); setAuthCodeError(""); setPasswordAttempted(false);
  }

  function openAuth(next: "login" | "signup" | "verify" | "forgot" | "reset") {
    authSessionId.current += 1;
    resetAuthFeedback();
    setAuthPassword("");
    if (next === "signup") setAuthName("");
    setAuthMode(next);
  }

  function closeAuth() {
    authSessionId.current += 1;
    resetAuthFeedback();
    setAuthPassword("");
    setAuthName("");
    setVerificationCode("");
    setAuthMode(null);
  }

  async function authSubmit(form: FormData) {
    const requestId = authSessionId.current;
    const submittedMode = authMode;
    const email = String(form.get("email") || authEmail || "").trim();
    const password = String(form.get("password") || authPassword || "");
    const displayName = String(form.get("name") || "").trim();
    setAuthEmail(email);
    setBusy(true); resetAuthFeedback();
    try {
      if (authMode === "signup" || authMode === "reset") {
        // Report every unmet requirement at once rather than one failed request at a time.
        const nameMissing = authMode === "signup" && !displayName;
        const unmet = unmetPasswordRules(password);
        if (nameMissing) setAuthNameError("Username is required.");
        if (unmet.length) { setPasswordAttempted(true); setAuthFieldError(passwordSummary(password)); }
        if (nameMissing || unmet.length) return;
      }
      if (!region || !userPoolId || !userPoolClientId) {
        setAuthError("Sign-in is not configured yet. Add the public Cognito environment values.");
        return;
      }
      if (authMode === "signup") {
        const result = await signUp({ username: email, password, options: { userAttributes: { email, name: displayName } } });
        if (requestId !== authSessionId.current) return;
        if (displayName && typeof window !== "undefined") {
          window.sessionStorage.setItem(PENDING_NAME_KEY, JSON.stringify({ email: email.toLowerCase(), name: displayName }));
        }
        setAuthPassword("");
        setVerificationCode("");
        if (result.isSignUpComplete) {
          openAuth("login");
          setAuthInfo("Your account is ready. Sign in to continue.");
        } else {
          openAuth("verify");
          setAuthInfo("Check your email for a verification code.");
        }
      } else if (authMode === "verify") {
        await confirmSignUp({ username: email, confirmationCode: String(form.get("code") || verificationCode).trim() });
        if (requestId !== authSessionId.current) return;
        setVerificationCode("");
        openAuth("login");
        setAuthInfo("Email verified. You can now sign in.");
      } else if (authMode === "forgot") {
        const result = await resetPassword({ username: email });
        if (requestId !== authSessionId.current) return;
        setVerificationCode(""); setAuthMode("reset");
        setAuthInfo(result.nextStep.resetPasswordStep === "CONFIRM_RESET_PASSWORD_WITH_CODE" ? "Check your email for a password reset code." : "Follow the instructions sent to your email.");
      } else if (authMode === "reset") {
        await confirmResetPassword({ username: email, confirmationCode: String(form.get("code") || verificationCode).trim(), newPassword: password });
        if (requestId !== authSessionId.current) return;
        setAuthPassword(""); setVerificationCode(""); openAuth("login");
        setAuthInfo("Password updated. Sign in with your new password.");
      } else {
        const result = await signIn({ username: email, password });
        if (requestId !== authSessionId.current) return;
        if (result.nextStep.signInStep === "CONFIRM_SIGN_UP") {
          setVerificationCode("");
          openAuth("verify");
          setAuthInfo("Verify your email to finish creating your account.");
          return;
        }
        if (result.nextStep.signInStep !== "DONE") {
          setAuthError(`Your account requires an additional sign-in step (${result.nextStep.signInStep}).`);
          return;
        }
        const session = await fetchAuthSession();
        const jwt = session.tokens?.accessToken?.toString();
        if (!jwt) throw new Error("No authenticated session was returned.");
        const attributes = await fetchUserAttributes().catch(() => ({ name: "", email: "" }));
        const current = await getCurrentUser();
        const savedNameRaw = typeof window !== "undefined" ? window.sessionStorage.getItem(PENDING_NAME_KEY) : null;
        let savedName = "";
        if (savedNameRaw) {
          try {
            const pending = JSON.parse(savedNameRaw) as { email?: unknown; name?: unknown };
            if (typeof pending.email === "string" && pending.email.toLowerCase() === email.toLowerCase() && typeof pending.name === "string") savedName = pending.name;
            else window.sessionStorage.removeItem(PENDING_NAME_KEY);
          } catch { window.sessionStorage.removeItem(PENDING_NAME_KEY); }
        }
        const resolvedName = (savedName || attributes.name || email.split("@")[0] || email).trim();
        const resolvedEmail = attributes.email || email;
        // Finish the profile call first so the dialog never lingers over a half signed-in page.
        let profileFailed = false;
        try {
          await createProfile(jwt, { name: resolvedName, email: resolvedEmail });
          if (typeof window !== "undefined") window.sessionStorage.removeItem(PENDING_NAME_KEY);
          if (typeof window !== "undefined") window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
        } catch {
          profileFailed = true;
          if (typeof window !== "undefined") window.sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify({ userId: current.userId, name: resolvedName }));
        }
        if (requestId !== authSessionId.current) return;
        setToken(jwt);
        setUser(resolvedName);
        setUserId(current.userId);
        setProfileName(resolvedName);
        setProfileEmail(resolvedEmail);
        setProfileRetry(profileFailed ? { userId: current.userId, name: resolvedName } : null);
        closeAuth();
        setMode("dashboard");
        // Sign-in happens on "/" and then moves to "/app", so hand the toast across the navigation.
        if (profileFailed) window.sessionStorage.setItem(FLASH_KEY, JSON.stringify({ text: "You are signed in, but account setup is incomplete.", tone: "error" }));
        else window.sessionStorage.setItem(FLASH_KEY, JSON.stringify({ text: `Welcome back, ${resolvedName}!`, tone: "success" }));
        router.replace("/app");
      }
    } catch (e) {
      if (requestId === authSessionId.current && authMode === submittedMode) {
        if (submittedMode === "login" && cognitoErrorName(e) === "UserNotConfirmedException") {
          setVerificationCode("");
          openAuth("verify");
          setAuthInfo("Verify your email to finish creating your account.");
        } else if ((submittedMode === "signup" || submittedMode === "reset") && isPasswordPolicyError(e)) {
          // The pool policy differs from our defaults: show the checklist plus the server's own wording.
          setPasswordAttempted(true); setAuthFieldError(errorText(e));
        } else if ((submittedMode === "verify" || submittedMode === "reset") && ["CodeMismatchException", "ExpiredCodeException"].includes(cognitoErrorName(e))) {
          setAuthCodeError(cognitoErrorName(e) === "ExpiredCodeException" ? "That code has expired. Request a new one." : "That code doesn't match. Check it and try again.");
        } else setAuthError(errorText(e));
      }
    } finally { setBusy(false); }
  }

  async function retryProfileCreation() {
    if (!profileRetry) return;
    setBusy(true);
    try {
      const current = await getCurrentUser();
      if (current.userId !== profileRetry.userId) {
        if (typeof window !== "undefined") window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
        setProfileRetry(null);
        notify("The pending profile belonged to a different account and was discarded.", "info");
        return;
      }
      const attributes = await fetchUserAttributes().catch(() => ({ email: "" }));
      await createProfile(token, { name: profileRetry.name, email: attributes.email || current.username });
      if (typeof window !== "undefined") window.sessionStorage.removeItem(PENDING_NAME_KEY);
      if (typeof window !== "undefined") window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
      setProfileRetry(null);
      notify("Your account profile is ready.", "success");
    } catch (error) {
      notify(`Profile setup could not finish. ${errorText(error)}`, "error", true);
    } finally { setBusy(false); }
  }

  async function submitGroup(form: FormData) {
    if (mode === "create") {
      const minVal = Number(form.get("minBudget"));
      const maxVal = Number(form.get("maxBudget"));
      if (!Number.isInteger(minVal) || !Number.isInteger(maxVal) || minVal < 0 || maxVal < minVal) {
        notify("Budgets must be whole numbers and maximum must be at least the minimum.", "error");
        return;
      }
    }
    if (actionLock.current) return;
    setBusy(true);
    try {
      if (mode === "create") {
        const result = await groupsApi.create(token, {
          name: String(form.get("name") || "").trim(),
          budgetMin: Number(form.get("minBudget")),
          budgetMax: Number(form.get("maxBudget")),
          exchangeDate: String(form.get("exchangeDate") || ""),
        });
        const group = result.group;
        notify(`“${group.name || "Your group"}” is ready${group.inviteCode ? ` · invite code ${group.inviteCode}` : ""}.`, "success");
        await loadGroups();
        // Land on the new group so the invite code is right there to share.
        if (!(await openGroup(group))) setMode("dashboard");
      } else {
        const code = String(form.get("code") || "").trim().toUpperCase();
        if (!code) { notify("Enter the invitation code.", "error"); return; }
        await groupsApi.joinByCode(token, code);
        notify("You joined the group.", "success");
        setMode("dashboard");
        await loadGroups();
      }
    } catch (e) { reportError(e); } finally { setBusy(false); }
  }

  async function logout() {
    try {
      await signOut();
      const text = "You're signed out. See you soon!";
      if (protectedRoute) window.sessionStorage.setItem(FLASH_KEY, JSON.stringify({ text, tone: "info" }));
      notify(text, "info");
    }
    catch (error) { reportError(error); }
    finally { clearLocalSession(); }
  }
  function clearLocalSession() {
    groupRequestId.current += 1;
    activeGroupId.current = null;
    authSessionId.current += 1;
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
      window.sessionStorage.removeItem(PENDING_NAME_KEY);
    }
    setProfileRetry(null);
    setToken(""); setUser(""); setUserId(""); setProfileName(""); setProfileEmail("");
    setGroups([]); setSelected(null); setAssignment(null); setMode("home");
  }
  function reportError(error: unknown) {
    notify(errorText(error), "error");
    if (error instanceof AuthExpiredError) {
      void signOut().catch(() => undefined).finally(() => {
        clearLocalSession();
        openAuth("login");
        setAuthError("Your session expired. Please sign in again.");
      });
    }
  }
  async function openGroup(group: Group) {
    activeGroupId.current = group.id;
    const requestId = ++groupRequestId.current;
    setBusy(true);
    try {
      const details = await groupsApi.get(token, group.id);
      if (requestId !== groupRequestId.current || activeGroupId.current !== group.id) return;
      setSelected(details);
      hydrateFromGroup(details);
      setMode("detail");
      return true;
    } catch (error) { if (requestId === groupRequestId.current && activeGroupId.current === group.id) reportError(error); return false; }
    finally { if (requestId === groupRequestId.current) setBusy(false); }
  }
  async function runAction<T>(action: () => Promise<T>, success: string | ((result: T) => string), opts?: { refreshGroup?: boolean; refreshList?: boolean; goDashboard?: boolean; onSuccess?: () => void }) {
    if (actionLock.current) return;
    actionLock.current = true; setBusy(true);
    try {
      const result = await action();
      if (opts?.goDashboard) { setSelected(null); setMode("dashboard"); await loadGroups(); }
      else {
        if (opts?.refreshList) await loadGroups();
        if (opts?.refreshGroup && selected) await refreshSelected(selected.id);
      }
      const successText = typeof success === "function" ? success(result) : success;
      notify(successText, "success");
      opts?.onSuccess?.();
      setEffect(successText.startsWith("Draw generated") ? "draw" : "confetti");
      window.setTimeout(() => setEffect(null), successText.startsWith("Draw generated") ? 2600 : 1700);
      return result;
    } catch (e) { reportError(e); } finally { actionLock.current = false; setBusy(false); }
  }
  const goTo = (next: Mode) => {
    if (next !== "home" && !user) { setMode("home"); openAuth("login"); notify("Sign in to access your account and exchanges.", "info"); return; }
    setMode(next);
  };

  const scrolled = useScrolled();
  const framed = !(mode === "home" && !user);
  const upcoming = groups
    .filter(g => { const d = daysUntil(g.exchangeDate); return d !== null && d >= 0; })
    .sort((x, y) => (daysUntil(x.exchangeDate) as number) - (daysUntil(y.exchangeDate) as number))[0];
  const organisingCount = groups.filter(g => g.isOrganizer).length;
  const isDrawLocked = ["SEALED", "REVEALING", "FROZEN"].includes(selected?.drawState || "");
  const removableParticipants = (selected?.participants || []).filter(
    (p): p is { userId: string; name: string } =>
      Boolean(p.userId) && Boolean(p.name) && p.userId !== selected?.organizerId
  );

  if (protectedRoute && (!sessionReady || !user)) {
    return <main className="grid min-h-screen place-items-center bg-[#f7f3e8] text-[#213c31]"><p className="flex items-center gap-3 rounded-full bg-[#fffdf7] px-5 py-3 text-sm"><LoadingSnowflake/> {sessionReady ? "Returning to sign in…" : "Checking your session…"}</p></main>;
  }

  return <main
    onSubmitCapture={event => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const minimum = form.elements.namedItem("minBudget");
      const maximum = form.elements.namedItem("maxBudget");
      if (minimum instanceof HTMLInputElement && maximum instanceof HTMLInputElement && (minimum.value === "" || maximum.value === "" || Number(maximum.value) < Number(minimum.value))) {
        event.preventDefault();
        event.stopPropagation();
        notify("Enter both budgets and make sure the maximum is at least the minimum.", "error");
        return;
      }
      for (const key of ["items", "interests", "dislikes"] as const) {
        const field = form.elements.namedItem(key);
        if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) continue;
        const normalized = field.value.split(key === "items" ? "\n" : ",").map(value => value.trim()).filter(Boolean).join(key === "items" ? "\n" : ", ");
        field.value = normalized;
        setWishlist(current => ({ ...current, [key]: normalized }));
      }
    }}
    className={`min-h-screen overflow-x-hidden text-[#213c31] ${framed ? "bg-[#087a49] p-2.5 sm:p-5" : "bg-[#f7f3e8]"}`}>
    {mode === "home" && <LandingChristmasAtmosphere/>}
    <SuccessCelebration kind={effect} recipient={assignment ? assignmentText(assignment) : undefined}/>
    {mode === "assignment" && assignment && (
      <div className="fixed inset-0 z-40 overflow-auto bg-[#f7f3e8]">
        <StorybookReveal
          recipient={assignmentText(assignment)}
          wishlist={assignment.recipient.wishlist}
          interests={assignment.recipient.interests}
          dislikes={assignment.recipient.dislikes}
          onBack={() => goTo("detail")}
        />
      </div>
    )}
    
    {drawing && <DrawLoadingScreen/>}
    {busy && !drawing && <div className="fixed bottom-5 left-5 z-30 flex items-center gap-2 rounded-full bg-[#245543] px-4 py-2 text-sm text-white"><LoadingSnowflake/> Working on it…</div>}
    <div className={framed ? "shell mx-auto min-h-[calc(100vh-1.25rem)] max-w-[1360px] overflow-clip rounded-[28px] bg-[#f7f3e8] sm:min-h-[calc(100vh-2.5rem)] sm:rounded-[48px]" : "shell"}>
    {!(mode === "home" && !user) && <header className={`sticky top-0 z-20 border-b border-[#e7ddca] bg-[#fbf8f0]/95 backdrop-blur transition-shadow duration-300 ${scrolled ? "shadow-[0_14px_30px_-22px_#173d30]" : ""}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><button onClick={() => goTo(user ? "dashboard" : "home")} className="flex items-center gap-2 text-left"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#245543] text-[#fffaf0]"><Gift size={20}/></span><span className="whitespace-nowrap font-serif text-lg font-bold tracking-tight sm:text-xl">Secret Santa, <i className="text-[#a34343]">Sorted</i></span></button>
        <nav className="flex items-center gap-1.5 text-sm">{user ? <>
          <button className={`navlink hidden sm:block ${mode === "dashboard" ? "bg-[#e9eddf] text-[#173d30]" : ""}`} onClick={() => goTo("dashboard")}>My groups</button>
          <button className={`navlink hidden sm:block ${mode === "create" ? "bg-[#e9eddf] text-[#173d30]" : ""}`} onClick={() => goTo("create")}>Create group</button>
          <button aria-label="Open your profile" title="Profile" aria-current={mode === "profile" ? "page" : undefined} className={`ml-1 flex h-10 items-center gap-2 rounded-full border py-1 pl-1 pr-3 hover:border-[#245543] ${mode === "profile" ? "border-[#245543] bg-[#e9eddf]" : "border-[#d9cfbb] bg-[#fffdf7]"}`} onClick={() => goTo("profile")}><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#245543] text-xs font-semibold text-white">{(profileName || user).trim().charAt(0).toUpperCase() || "?"}</span><span className="hidden max-w-[110px] truncate text-sm font-medium sm:block">{profileName || user}</span></button>
          <button className="navlink" title="Sign out" aria-label="Sign out" onClick={logout}><LogOut size={17}/></button>
        </> : <><button className="navlink" onClick={() => openAuth("login")}>Log in</button><button className="rounded-full bg-[#245543] px-4 py-2 font-medium text-white hover:bg-[#173d30]" onClick={() => openAuth("signup")}>Get started</button></>}</nav>
      </div>
    </header>}
    <ConfirmDialog request={confirmRequest} busy={busy} onClose={()=>setConfirmRequest(null)}/>
    <Toast toast={toast ? { ...toast, action: toast.retry && profileRetry ? { label: "Retry profile setup", busyLabel: "Retrying…", onClick: () => void retryProfileCreation() } : undefined } : null} busy={busy} onClose={dismissToast}/>
    {mode === "profile" && user && <ProfileScreen username={profileName || user} email={profileEmail} userId={userId} token={token} groups={groups} profilePending={Boolean(profileRetry)} onBack={() => goTo("dashboard")} onLogout={logout} onNameSaved={name => { setProfileName(name); setUser(name); }} onOpenGroups={() => goTo("dashboard")} onNotify={notify} onRetryProfile={profileRetry ? () => void retryProfileCreation() : undefined}/>}

    {mode === "home" && <>
      <LandingHero onStart={() => openAuth("signup")} onJoin={() => openAuth("signup")} onLogin={() => openAuth("login")}/>
      <section className="relative z-10 bg-[#f7f3e8]">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-14 md:grid-cols-[1.1fr_.9fr]">
          <Reveal><div>
            <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-[#a34343]"><Leaf size={15}/> A little less organising, a lot more giving</p>
            <h2 className="max-w-xl font-serif text-4xl leading-tight tracking-tight sm:text-5xl">Make Christmas <span className="text-[#a34343]">feel like Christmas.</span></h2>
            <p className="mt-5 max-w-lg text-lg leading-8 text-[#5c6b60]">Run a gift exchange for friends in different cities. Set a budget, let people share a wishlist privately, and tell each person who they drew.</p>
          </div></Reveal>
          <Reveal delay={160}><GiftStack className="order-first md:order-none"/></Reveal>
        </div>
      </section>
      <section className="border-y border-[#e6ddca] bg-[#fffdf7]">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <h2 className="text-xs font-bold uppercase tracking-[.2em] text-[#a34343]">How it works</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">{[
            { n: "01", gift: <GiftBox body="#b32428" lid="#9b1c1f" ribbon="#f4c25a" className="h-14 w-14"/>, t: "Gather your people", d: "Create a group and invite everyone with a simple code." },
            { n: "02", gift: <GiftBox body="#2f7660" lid="#245543" ribbon="#f4c25a" stripe="#265f4d" className="h-14 w-14"/>, t: "Set the little details", d: "Choose the date, budget, and any pairs that should not be matched." },
            { n: "03", gift: <GiftBox body="#fbbb1f" lid="#e6a312" ribbon="#b32428" className="h-14 w-14"/>, t: "Let the magic happen", d: "Draw names privately and reveal your recipient when ready." },
          ].map((x, idx) => <Reveal key={x.n} delay={idx * 130}><div className="h-full rounded-2xl border border-[#ece3d0] bg-[#fbf8f0] p-5 transition hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-22px_#485d48]"><div className="flex items-center justify-between">{x.gift}<span className="font-serif text-2xl text-[#b99551]">{x.n}</span></div><h3 className="mt-4 font-serif text-xl">{x.t}</h3><p className="mt-2 leading-6 text-[#657167]">{x.d}</p></div></Reveal>)}</div>
        </div>
      </section>
      <FaqSection/>
      <LandingCta onStart={() => openAuth("signup")}/>
    </>}

    {authMode && <div className="fixed inset-0 z-30 flex items-start justify-center p-3 sm:justify-end sm:p-6 sm:pt-[6.9rem] lg:pr-[max(1.5rem,calc((100vw-1180px)/2+1.5rem))]" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)closeAuth()}}>
      <form action={authSubmit} noValidate role="dialog" aria-modal="true" aria-labelledby="auth-title" className="flex max-h-[calc(100svh-1.5rem)] w-full max-w-[26rem] flex-col overflow-hidden rounded-[28px] sm:max-h-[calc(100svh-8.4rem)] border border-[#e6ddca] bg-[#fffdf7] shadow-2xl [&_.field-input]:py-2.5 [&_.field-input]:text-[15px] [&_.field-label]:mt-3.5 [&_.field-label]:text-sm [&_.field-input]:mt-1.5 [&_.solid-button]:py-2.5">
        <div aria-hidden className="relative h-16 shrink-0 overflow-hidden bg-[#141f3f] sm:h-20"><NightScene className="absolute inset-0 h-full w-full"/><LightsGarland className="absolute inset-x-0 top-0 h-8 w-full" count={18}/><div className="absolute inset-0 bg-gradient-to-t from-[#fffdf7] via-transparent to-transparent"/></div>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-5 pt-1 sm:p-6 sm:pt-1.5">
        <div className="flex items-start justify-between gap-4">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a34343]">{authMode === "signup" ? "A new tradition" : authMode === "verify" || authMode === "reset" ? "One last step" : authMode === "forgot" ? "Account recovery" : "Welcome back"}</p>
          <button type="button" aria-label="Close" disabled={busy} onClick={closeAuth} className="-mr-2 -mt-2 rounded-full p-2 text-[#6b7a6f] hover:bg-[#e9eddf] disabled:opacity-50"><X size={18}/></button>
        </div>
        <h2 id="auth-title" className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">{authMode === "signup" ? "Create your account" : authMode === "verify" ? "Verify your email" : authMode === "forgot" ? "Reset your password" : authMode === "reset" ? "Choose a new password" : "Sign in"}</h2>
        <p className="mt-1.5 text-sm text-[#68766b]">{authMode === "signup" ? "Takes a minute. We'll email you a code to confirm." : authMode === "verify" ? `Enter the code we sent to ${authEmail || "your email"}.` : authMode === "forgot" ? "Enter your email and we'll send a reset code." : authMode === "reset" ? "Enter the code from your email and pick a new password." : "Pick up where you left off."}</p>
        {authInfo && <p role="status" className="mt-4 rounded-xl border border-[#cfdcc9] bg-[#eef3e8] px-3 py-2 text-sm text-[#245543]">{authInfo}</p>}
        {authMode === "signup" && <label className="field-label">Username<input required name="name" value={authName} onChange={e=>setAuthName(e.target.value)} autoComplete="name" placeholder="Alex Rivera" aria-invalid={Boolean(authNameError)} className="field-input"/>{authNameError && <span role="alert" className="mt-1.5 block text-sm font-normal text-[#a34343]">{authNameError}</span>}</label>}
        <label className="field-label">Email<input required type="email" name="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" className="field-input"/></label>
        {(authMode === "verify" || authMode === "reset") && <label className="field-label">{authMode === "reset" ? "Password reset code" : "Verification code"}<input required name="code" inputMode="numeric" autoComplete="one-time-code" value={verificationCode} onChange={e=>setVerificationCode(e.target.value)} aria-invalid={Boolean(authCodeError)} className="field-input tracking-[.3em]"/>{authCodeError && <span role="alert" className="mt-1.5 block text-sm font-normal text-[#a34343]">{authCodeError}</span>}</label>}
        {(authMode === "login" || authMode === "signup" || authMode === "reset") && <PasswordField label={authMode === "reset" ? "New password" : "Password"} name="password" value={authPassword} onChange={setAuthPassword} autoComplete={authMode === "login" ? "current-password" : "new-password"} showRules={authMode !== "login"} attempted={passwordAttempted} error={authFieldError}/>}
        {authError && <p role="alert" className="mt-4 rounded-xl border border-[#e4c8be] bg-[#f8ece8] px-3 py-2 text-sm text-[#8a3a32]">{authError}</p>}
        <button disabled={busy} className="solid-button mt-6 w-full justify-center">{busy ? "Please wait…" : authMode === "signup" ? "Create account" : authMode === "verify" ? "Verify email" : authMode === "forgot" ? "Send reset code" : authMode === "reset" ? "Update password" : "Log in"}</button>
        <div className="mt-5 text-center text-sm text-[#627065]">{authMode === "login" ? <><button type="button" disabled={busy} className="mb-3 block w-full text-center text-sm font-semibold text-[#245543] disabled:opacity-50" onClick={()=>{setAuthPassword("");openAuth("forgot")}}>Forgot password?</button>New here? <button type="button" disabled={busy} className="font-semibold text-[#245543] disabled:opacity-50" onClick={()=>{setAuthPassword("");setAuthName("");openAuth("signup")}}>Create an account</button></> : authMode === "signup" ? <>Already a member? <button type="button" disabled={busy} className="font-semibold text-[#245543] disabled:opacity-50" onClick={()=>{setAuthPassword("");openAuth("login")}}>Log in</button></> : <>{authMode === "verify" ? "Already verified? " : "Remembered your password? "}<button type="button" disabled={busy} className="font-semibold text-[#245543] disabled:opacity-50" onClick={()=>openAuth("login")}>Back to log in</button></>}</div>
        </div>
      </form>
    </div>}

    {mode === "dashboard" && <div className="mx-auto max-w-6xl space-y-8 px-5 py-8">
      <PageBanner eyebrow="Your little corner of Christmas" title={`Hello, ${profileName || user.split("@")[0]}`} subtitle={upcoming ? <>Next up: <strong className="font-semibold text-white">{upcoming.name}</strong> · {countdownText(upcoming.exchangeDate)}</> : "Create an exchange or join one with an invitation code."} actions={<><button className="solid-button" onClick={()=>goTo("create")}><Plus size={16}/> Create group</button><button className="inline-flex items-center gap-2 rounded-full border-2 border-[#fffaf0]/80 px-5 py-2.5 font-ui text-sm text-[#fffaf0] hover:bg-[#fffaf0]/10" onClick={()=>goTo("join")}><Users size={16}/> Join a group</button></>}/>
      {groups.length > 0 && <div className="grid gap-4 sm:grid-cols-3"><StatTile tone={0} delay={0} icon={<Gift size={22}/>} label="Exchanges" value={<CountUp to={groups.length}/>}/><StatTile tone={1} delay={90} icon={<Crown size={22}/>} label="Organising" value={<CountUp to={organisingCount}/>}/><StatTile tone={2} delay={180} icon={<CalendarDays size={22}/>} label="Next exchange" value={upcoming ? ((daysUntil(upcoming.exchangeDate) as number) === 0 ? "Today" : <><CountUp to={daysUntil(upcoming.exchangeDate) as number}/> days</>) : "—"} hint={upcoming?.name}/></div>}
      <section>
        <div className="flex items-center justify-between"><h2 className="font-serif text-2xl font-semibold">Your exchanges</h2><button className="font-ui text-sm text-[#245543] underline underline-offset-4" onClick={()=>loadGroups()}>{busy?"Refreshing…":"Refresh"}</button></div>
        {busy && groups.length===0 ? <p className="py-12 text-center text-[#758075]">Gathering your groups…</p> : groups.length===0 ? <div className="mt-5 rounded-[32px] border border-dashed border-[#d2c7b1] bg-[#fffdf7] px-6 py-10 text-center"><GiftStack className="mx-auto max-w-[260px]"/><h3 className="mt-2 font-serif text-2xl font-semibold">A little room for holiday magic</h3><p className="mx-auto mt-2 max-w-sm text-[#68766b]">Create an exchange or join one with an invitation code.</p><div className="mt-6 flex flex-wrap justify-center gap-2"><button className="solid-button" onClick={()=>goTo("create")}><Plus size={16}/> Create group</button><button className="outline-button" onClick={()=>goTo("join")}><Users size={16}/> Join with a code</button></div></div> : <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{groups.map((g,i)=><GroupCard key={g.id} group={g} index={i} onOpen={()=>openGroup(g)}/>)}</div>}
      </section>
    </div>}

    {(mode === "create" || mode === "join") && <div className="mx-auto max-w-5xl space-y-6 px-5 py-8">
      <PageBanner compact variant={mode === "create" ? 0 : 2} back={{label:"Back to exchanges",onClick:()=>goTo("dashboard")}} eyebrow={mode === "create" ? "New exchange" : "Have a code?"} title={mode === "create" ? "Start an exchange" : "Join the gathering"} subtitle={mode === "create" ? "Set the scene; you can fine-tune things later." : "Enter the invitation code shared by the organiser."}/>
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
        <form action={submitGroup} className="rounded-[28px] border border-[#e4dac6] bg-[#fffdf7] p-6 sm:p-8 [&>label:first-child]:!mt-0">{mode === "create" ? <><label className="field-label">Group name<input required name="name" placeholder="The Johnson family" className="field-input"/></label><div className="grid gap-4 sm:grid-cols-2"><label className="field-label">Minimum budget<input required type="number" min="0" step="1" name="minBudget" placeholder="20" className="field-input"/></label><label className="field-label">Maximum budget<input required type="number" min="0" step="1" name="maxBudget" placeholder="50" className="field-input"/></label></div><label className="field-label">Exchange date<input required type="date" name="exchangeDate" className="field-input"/></label></> : <label className="field-label">Invitation code<input required name="code" autoCapitalize="characters" className="field-input" placeholder="e.g. HOLIDAY-24" autoComplete="off"/></label>}<button disabled={busy} className="solid-button mt-4 w-full justify-center">{busy?"Working…":mode==="create"?"Create group":"Join group"}</button></form>
        <TipCard title={mode === "create" ? "Good to know" : "Where's my code?"} tips={mode === "create" ? ["Pick a budget range everyone is comfortable with.", "You'll get an invite code to share once the group is created.", "You can adjust the details until the draw starts."] : ["Ask the organiser for the invitation code.", "Codes aren't case-sensitive.", "Once you're in, add a wishlist so your Santa knows what you love."]}/>
      </div>
    </div>}

    {mode === "detail" && selected && <div className="mx-auto max-w-6xl space-y-6 px-5 py-8">
      <PageBanner variant={1} back={{label:"All exchanges",onClick:()=>goTo("dashboard")}} eyebrow="Your exchange" title={selected.name} subtitle={<>{selected.exchangeDate ? `${formatDate(selected.exchangeDate)} · ` : ""}{countdownText(selected.exchangeDate)}</>} actions={<StatusChip state={selected.drawState}/>}/>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatTile tone={0} delay={0} icon={<CalendarDays size={22}/>} label="Exchange date" value={selected.exchangeDate?formatDate(selected.exchangeDate):"Not set"}/>
            <StatTile tone={1} delay={90} icon={<Users size={22}/>} label="Participants" value={String(selected.participantCount??selected.participants?.length?? "—")}/>
            <StatTile tone={2} delay={180} icon={<Gift size={22}/>} label="Gift budget" value={selected.budgetMin!=null?`$${selected.budgetMin}–$${selected.budgetMax}`:"Not set"}/>
          </div>
          <section className="rounded-[28px] border border-[#e4dac6] bg-[#fffdf7] p-6">
            <h2 className="font-serif text-2xl font-semibold">Participants</h2>
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">{(selected.participants||[]).map((p,i)=><div key={p.userId || i} className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#f7f3e8] p-3"><Avatar name={p.name||p.email||"?"} index={i} size="lg" delay={120 + i * 60}/><span className="min-w-0 flex-1 truncate font-medium">{p.name||p.email||"Participant"}{p.userId === userId && <span className="font-normal text-[#778276]"> (you)</span>}</span>{p.userId === selected.organizerId && <span className="inline-flex items-center gap-1 rounded-full bg-[#fdeeba] px-2.5 py-1 font-ui text-[11px] text-[#6b4a00]"><Crown size={12}/> Organiser</span>}</div>)}</div>
            {!selected.participants?.length&&<p className="py-4 text-sm text-[#738075]">Participant details are not available in the API response.</p>}
          </section>
          {selected.isOrganizer && <section className="rounded-[28px] border border-[#e4dac6] bg-[#fffdf7] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="font-ui text-xs uppercase tracking-wider text-[#a34343]">Organiser controls</p><h2 className="mt-1 font-serif text-2xl font-semibold">Ready to draw names?</h2><p className="mt-1 max-w-md text-sm text-[#68766b]">Everyone gets their match privately. Wishlists and restrictions lock once you start.</p></div>
            <button disabled={busy || isDrawLocked} className="solid-button !py-2.5" onClick={()=>{ask("Start the draw now? Participants will not be able to change wishlists or restrictions afterwards.",()=>{setDrawing(true);const startedAt=Date.now();void runAction(()=>groupsApi.draw(token,selected.id),(res)=>`Draw generated successfully${res.participantCount ? ` for ${res.participantCount} participants` : ""}.`,{refreshGroup:true,refreshList:true}).finally(()=>window.setTimeout(()=>setDrawing(false),Math.max(0,2000-(Date.now()-startedAt))))},{title:"Start the draw?",confirmLabel:"Start the draw"})}}>Start Secret Santa draw</button></div>
            {removableParticipants.length > 0 && <div className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-[#e4dac6] bg-[#fffdf7] p-4"><label className="min-w-[180px] flex-1 text-xs font-semibold uppercase tracking-wider text-[#778276]">Remove a participant<select value={dropoutTarget} onChange={e=>setDropoutTarget(e.target.value)} className="field-input mt-1"><option value="">Select a participant…</option>{removableParticipants.map(p=><option key={p.userId} value={p.userId}>{p.name}</option>)}</select></label><label className="min-w-[180px] flex-1 text-xs font-semibold uppercase tracking-wider text-[#778276]">Reason (optional)<input value={dropoutReason} onChange={e=>setDropoutReason(e.target.value)} placeholder="Unable to participate" className="field-input mt-1"/></label><button disabled={busy || !dropoutTarget} className="rounded-full border border-[#d8c5bd] px-5 py-2.5 text-sm font-semibold text-[#a34343] disabled:opacity-50" onClick={()=>{const chosen=removableParticipants.find(p=>p.userId===dropoutTarget);if(chosen)ask(`Remove ${chosen.name} from this exchange? If someone has already revealed their match, the round will be frozen.`,()=>void runAction(()=>groupsApi.dropout(token,selected.id,dropoutTarget,dropoutReason),(res)=>res.status==="FROZEN"?"Participant removed. Because someone already revealed their match, this round is now FROZEN.":res.status==="REGENERATED"?"Participant removed. A new sealed draw was generated.":res.status==="REGENERATION_FAILED"?"Participant removed, but no valid redraw exists. Adjust restrictions or participants and draw again.":"Participant removed.",{refreshGroup:true,refreshList:true}),{title:"Remove participant?",confirmLabel:"Remove",danger:true})}}>Remove participant</button></div>}
          </section>}
          {selected.isOrganizer && <section className="rounded-[28px] border border-[#e4dac6] bg-[#fffdf7] p-6">
            <p className="font-ui text-xs uppercase tracking-wider text-[#a34343]">Group ownership</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold">Hand over or close the group</h2>
            {removableParticipants.length > 0 ? <div className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl border border-[#e4dac6] p-4">
              <label className="min-w-[200px] flex-1 text-xs font-semibold uppercase tracking-wider text-[#778276]">Make this person the organiser<select value={transferTarget} onChange={e=>setTransferTarget(e.target.value)} className="field-input mt-1"><option value="">Select a participant…</option>{removableParticipants.map(p=><option key={p.userId} value={p.userId}>{p.name}</option>)}</select></label>
              <button disabled={busy || !transferTarget} className="outline-button" onClick={()=>{const chosen=removableParticipants.find(p=>p.userId===transferTarget);if(chosen)ask(`Make ${chosen.name} the organiser? You will become a regular participant.`,()=>void runAction(()=>groupsApi.transfer(token,selected.id,transferTarget),`${chosen.name} is now the organiser.`,{refreshGroup:true,refreshList:true}),{title:"Hand over the group?",confirmLabel:"Make organiser"})}}>Make organiser</button>
              <button disabled={busy || !transferTarget} className="solid-button" onClick={()=>{const chosen=removableParticipants.find(p=>p.userId===transferTarget);if(chosen)ask(`Make ${chosen.name} the organiser and leave this group? You will no longer be part of it.`,()=>void runAction(async()=>{await groupsApi.transfer(token,selected.id,transferTarget);return groupsApi.leave(token,selected.id)},`${chosen.name} is now the organiser. You left the group.`,{goDashboard:true}),{title:"Hand over and leave?",confirmLabel:"Make organiser & leave"})}}>Make organiser &amp; leave</button>
            </div> : <p className="mt-3 text-sm text-[#68766b]">Once someone else joins, you can hand the group over to them here.</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ecd2cb] bg-[#fdf3f0] p-4">
              <div><p className="font-semibold text-[#8a3a32]">Delete this group</p><p className="mt-0.5 max-w-md text-sm text-[#8a5a52]">Removes the group, every participant&apos;s wishlist and the draw for everyone. This can&apos;t be undone.</p></div>
              <button disabled={busy} className="rounded-full bg-[#b02a28] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#962220] disabled:opacity-50" onClick={()=>{ask(`Delete “${selected.name}” for everyone? Members, wishlists and draws will all be removed. This can't be undone.`,()=>void runAction(()=>groupsApi.remove(token,selected.id),"The group was deleted.",{goDashboard:true}),{title:"Delete this group?",confirmLabel:"Delete group",danger:true})}}>Delete group</button>
            </div>
          </section>}
        </div>
        <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <h2 className="font-serif text-xl font-semibold">Make it yours</h2>
          <ActionTile tone={0} delay={0} icon={<Gift size={20}/>} label="My wishlist" hint="Ideas, interests and dislikes" onClick={()=>goTo("wishlist")}/>
          <ActionTile tone={1} delay={70} icon={<Ban size={20}/>} label="My restrictions" hint="People you shouldn't draw" onClick={()=>goTo("restrictions")}/>
          {selected.isOrganizer && <ActionTile tone={3} delay={140} icon={<Settings size={20}/>} label="Group settings" hint="Budget, date and deadline" onClick={()=>goTo("settings")}/>}
          <ActionTile tone={2} delay={210} icon={<Sparkles size={20}/>} label="Reveal my recipient" hint="Only you will see it" onClick={async()=>{const value=await runAction(()=>groupsApi.assignment(token,selected.id),"Your assignment is ready.",{refreshGroup:true});if(value){setAssignment(value as Assignment);goTo("assignment")}}}/>
          {selected.inviteCode && <InviteCodeCard code={selected.inviteCode}/>}
          {!selected.isOrganizer && <button className="w-full rounded-2xl border border-[#e4c8be] px-4 py-3 text-left font-ui text-sm text-[#a34343] hover:bg-[#f8ece8]" onClick={()=>{ask("Are you sure you want to leave this exchange?",()=>void runAction(()=>groupsApi.leave(token,selected.id),"You left the group.",{goDashboard:true}),{title:"Leave this exchange?",confirmLabel:"Leave",danger:true})}}>Leave group</button>}
        </aside>
      </div>
    </div>}

    {(mode === "wishlist" || mode === "settings") && selected && <div className="mx-auto max-w-5xl space-y-6 px-5 py-8">
      <PageBanner compact variant={mode === "wishlist" ? 2 : 1} back={{label:selected.name,onClick:()=>goTo("detail")}} eyebrow={selected.name} title={mode === "wishlist"?"My wishlist":"Group settings"} subtitle={mode === "wishlist"?"Your wishlist is private until the draw reveals it to your Secret Santa.":"Update exchange details before the draw begins."}/>
      {isDrawLocked && <p className="rounded-2xl border border-[#e4c8be] bg-[#f8ece8] px-4 py-3 text-sm text-[#8a3a32]">Changes are locked because the draw has already started.</p>}
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
      <form className="rounded-[28px] border border-[#e4dac6] bg-[#fffdf7] p-6 sm:p-8 [&>label:first-child]:!mt-0" onSubmit={async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);let operation:Promise<unknown>;if(mode==="wishlist"){operation=groupsApi.wishlist(token,selected.id,{wishlist:String(fd.get("items")).split("\n").map(x=>x.trim()).filter(Boolean),interests:String(fd.get("interests")).split(",").map(x=>x.trim()).filter(Boolean),dislikes:String(fd.get("dislikes")).split(",").map(x=>x.trim()).filter(Boolean)});}else{const deadlineRaw=String(fd.get("deadline")||"").trim();operation=groupsApi.settings(token,selected.id,{budgetMin:Number(fd.get("minBudget")),budgetMax:Number(fd.get("maxBudget")),exchangeDate:String(fd.get("exchangeDate")||""),...(deadlineRaw?{deadline:deadlineRaw}:{})});}await runAction(()=>operation,"Changes saved.",{refreshGroup:true,refreshList:mode==="settings",onSuccess:()=>setMode("detail")})}}>
      {mode==="wishlist"?<><label className="field-label">Gift ideas <span className="font-normal text-[#778276]">(one per line)</span><textarea name="items" rows={4} value={wishlist.items} onChange={e=>setWishlist(current=>({...current,items:e.target.value}))} disabled={isDrawLocked} className="field-input" placeholder="A book by my favourite author&#10;A cosy wool scarf"/></label><label className="field-label">Interests <span className="font-normal text-[#778276]">(comma separated)</span><input name="interests" value={wishlist.interests} onChange={e=>setWishlist(current=>({...current,interests:e.target.value}))} disabled={isDrawLocked} className="field-input" placeholder="Gardening, coffee, hiking"/></label><label className="field-label">Things I dislike<input name="dislikes" value={wishlist.dislikes} onChange={e=>setWishlist(current=>({...current,dislikes:e.target.value}))} disabled={isDrawLocked} className="field-input" placeholder="Scented candles"/></label></>:<><label className="field-label">Group name<input required name="name" defaultValue={selected.name} className="field-input" readOnly/><p className="text-xs text-[#778276]">Group name cannot be changed after creation.</p></label><div className="grid grid-cols-2 gap-3"><label className="field-label">Minimum budget<input type="number" min="0" step="1" name="minBudget" disabled={isDrawLocked} defaultValue={selected.budgetMin} className="field-input"/></label><label className="field-label">Maximum budget<input type="number" min="0" step="1" name="maxBudget" disabled={isDrawLocked} defaultValue={selected.budgetMax} className="field-input"/></label></div><label className="field-label">Exchange date<input type="date" name="exchangeDate" disabled={isDrawLocked} defaultValue={selected.exchangeDate?.slice(0,10)} className="field-input"/></label><label className="field-label">Deadline (optional)<input type="date" name="deadline" disabled={isDrawLocked} defaultValue={selected.deadline?.slice(0,10)} className="field-input"/></label></>}<button disabled={busy || isDrawLocked} className="solid-button mt-4 w-full justify-center disabled:opacity-50">{busy?"Saving…":"Save changes"}</button></form>
      <TipCard title={mode === "wishlist" ? "Wishlist tips" : "Good to know"} tips={mode === "wishlist" ? ["One idea per line works best.", "Interests help when ideas run dry.", "Mention dislikes so you don't get scented candles."] : ["Budget and date are visible to everyone in the group.", "Changes lock once the draw starts.", "The group name can't be changed after creation."]}/>
      </div>
    </div>}

    {mode === "restrictions" && selected && <div className="mx-auto max-w-5xl space-y-6 px-5 py-8">
      <PageBanner compact variant={1} back={{label:selected.name,onClick:()=>goTo("detail")}} eyebrow={selected.name} title="My restrictions" subtitle="Select participants you shouldn't draw as your recipient. They can still draw you."/>
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
        <RestrictionPicker group={selected} currentUserId={userId} token={token} selected={restrictionDraft} setSelected={setRestrictionDraft} onMessage={(text, tone) => notify(text, tone)} onExpired={() => reportError(new AuthExpiredError())} onSaved={async () => { await refreshSelected(selected.id); setMode("detail"); }}/>
        <TipCard title="How blocking works" tips={["Blocking is one-way: you won't draw them, but they can still draw you.", "Block as few people as you can. Too many restrictions can make a valid draw impossible.", "Restrictions lock once the draw starts."]}/>
      </div>
    </div>}

    {mode === "assignment" && <div className="mx-auto max-w-xl px-5 py-16 text-center"><button onClick={()=>goTo("detail")} className="float-left text-sm text-[#56705f]">← Back to group</button><div className="mx-auto mt-14 flex h-40 w-40 items-center justify-center rounded-full bg-[#e9eddf] text-[#a34343]"><Gift size={72}/></div><p className="mt-8 text-xs font-bold uppercase tracking-[.2em] text-[#a34343]">Just for your eyes</p><h1 className="mt-2 font-serif text-4xl">Your Secret Santa recipient</h1><p className="mt-5 rounded-3xl border border-[#e4dac6] bg-[#fffdf7] p-8 text-xl">{assignmentText(assignment)}</p><p className="mt-4 text-sm text-[#708073]">Keep it under wraps — this is your secret.</p></div>}
    {user && <footer className="mt-16 border-t border-[#e5ddcc] py-7 text-center text-xs text-[#758075]">Made for a little more joy this Christmas <span className="text-[#a34343]">✳</span></footer>}
    </div>
  </main>;
}
function errorText(e: unknown) { return e instanceof Error ? e.message : "Something went wrong. Please try again."; }
function assignmentText(value: Assignment | null): string { if (!value) return "Assignment response received, but the recipient field is not documented by the backend yet."; return value.recipient.name || "Assignment received; recipient name unavailable."; }
export default function Home() { return <SecretSantaApplication />; }
