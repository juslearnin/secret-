"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Amplify } from "aws-amplify";
import { signIn, signOut, signUp, confirmSignUp, resetPassword, confirmResetPassword, fetchAuthSession, getCurrentUser, fetchUserAttributes } from "aws-amplify/auth";
import { CalendarDays, Gift, Leaf, LogOut, Plus, Users, Snowflake, ArrowRight, Sparkles } from "lucide-react";
import { AuthExpiredError, createProfile, groupsApi, type Group, type Assignment } from "@/lib/api";
import { RestrictionPicker } from "@/components/restriction-picker";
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

function formatDrawState(state?: string) {
  switch (state) {
    case "SEALED": return "Drawn · sealed";
    case "REVEALING": return "Revealing";
    case "FROZEN": return "Frozen";
    case "INVALIDATED": return "Needs redraw";
    case "NOT_STARTED":
    default: return "Planning";
  }
}

function formatDate(value?: string) {
  if (!value) return "Date to be decided";
  const parts = value.slice(0, 10).split("-").map(Number);
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString();
  }
  return new Date(value).toLocaleDateString();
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
  const [groups, setGroups] = useState<Group[]>([]);
  const [selected, setSelected] = useState<Group | null>(null);
  const [busy, setBusy] = useState(false);
  const actionLock = useRef(false);
  const restoreStarted = useRef(false);
  const groupRequestId = useRef(0);
  const activeGroupId = useRef<string | null>(null);
  const authSessionId = useRef(0);
  const [message, setMessage] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup" | "verify" | "forgot" | "reset" | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authError, setAuthError] = useState("");
  const [authFieldError, setAuthFieldError] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [profileRetry, setProfileRetry] = useState<{ userId: string; name: string } | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [demo, setDemo] = useState(false);
  const [effect, setEffect] = useState<"confetti" | "draw" | "reveal" | null>(null);
  const [wishlist, setWishlist] = useState({ items: "", interests: "", dislikes: "" });
  const [restrictionDraft, setRestrictionDraft] = useState<string[]>([]);
  const [dropoutTarget, setDropoutTarget] = useState("");
  const [dropoutReason, setDropoutReason] = useState("");

  function startDemo() {
    setDemo(true);
    setUser("Taylor (demo)");
    setUserId("demo-taylor");
    setProfileName("Taylor");
    setProfileEmail("taylor@example.com");
    setGroups([{
      id: "demo-family",
      name: "The Winter Family Exchange",
      organizerId: "demo-taylor",
      isOrganizer: true,
      exchangeDate: "2026-12-24",
      budgetMin: 25,
      budgetMax: 60,
      participantCount: 6,
      participants: [
        { userId: "demo-taylor", name: "Taylor (you)" },
        { userId: "demo-alex", name: "Alex" },
        { userId: "demo-jordan", name: "Jordan" },
        { userId: "demo-morgan", name: "Morgan" },
        { userId: "demo-casey", name: "Casey" },
        { userId: "demo-riley", name: "Riley" },
      ],
      drawState: "NOT_STARTED",
      inviteCode: "WINTER-DEMO",
    }]);
    setSelected(null);
    setToken("DEMO");
    setMessage("Demo preview only — sample data is not saved and no AWS services are contacted.");
    setMode("dashboard");
  }

  function hydrateFromGroup(group: Group) {
    setWishlist({
      items: (group.myData?.wishlist ?? []).join("\n"),
      interests: (group.myData?.interests ?? []).join(", "),
      dislikes: (group.myData?.dislikes ?? []).join(", "),
    });
    setRestrictionDraft(group.myData?.restrictions ?? []);
    setDropoutTarget("");
    setDropoutReason("");
  }

  useEffect(() => { if (!restoreStarted.current) { restoreStarted.current = true; void restore(); } }, []);
  useEffect(() => {
    if (sessionReady && protectedRoute && !user && !demo) router.replace("/");
    if (sessionReady && !user && !demo && mode !== "home") { setMode("home"); openAuth("login"); }
  }, [user, demo, mode, protectedRoute, router, sessionReady]);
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
        setMessage("Your account is signed in, but profile setup is still pending.");
      }
    } catch { /* no active Cognito session */ }
    finally { setSessionReady(true); }
  }

  async function loadGroups(jwt = token) {
    if (demo) return;
    setBusy(true); setMessage("");
    try { const result = await groupsApi.list(jwt); setGroups(result.groups || []); }
    catch (e) { reportError(e); }
    finally { setBusy(false); }
  }

  async function refreshSelected(groupId: string, jwt = token) {
    if (demo) return;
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

  function openAuth(next: "login" | "signup" | "verify" | "forgot" | "reset") {
    authSessionId.current += 1;
    setAuthError("");
    setAuthFieldError("");
    setAuthPassword("");
    if (next === "signup") setAuthName("");
    setAuthMode(next);
  }

  function closeAuth() {
    authSessionId.current += 1;
    setAuthError("");
    setAuthFieldError("");
    setAuthPassword("");
    setAuthName("");
    setVerificationCode("");
    setAuthMode(null);
  }

  async function authSubmit(form: FormData) {
    const requestId = authSessionId.current;
    const submittedMode = authMode;
    if (!region || !userPoolId || !userPoolClientId) {
      setAuthError("Sign-in is not configured yet. Add the public Cognito environment values.");
      return;
    }
    const email = String(form.get("email") || authEmail || "").trim();
    const password = String(form.get("password") || authPassword || "");
    const displayName = String(form.get("name") || "").trim();
    setAuthEmail(email);
    setBusy(true); setAuthError(""); setAuthFieldError("");
    try {
      if (authMode === "signup") {
        if (password.length < 8) {
          setAuthFieldError("Password must be at least 8 characters.");
          return;
        }
        if (!displayName) { setAuthFieldError("Username is required."); return; }
        const result = await signUp({ username: email, password, options: { userAttributes: { email, name: displayName } } });
        if (requestId !== authSessionId.current) return;
        if (displayName && typeof window !== "undefined") {
          window.sessionStorage.setItem(PENDING_NAME_KEY, JSON.stringify({ email: email.toLowerCase(), name: displayName }));
        }
        setAuthPassword("");
        setVerificationCode("");
        if (result.isSignUpComplete) {
          openAuth("login");
          setAuthError("Your account is ready. Sign in to continue.");
        } else {
          openAuth("verify");
          setAuthError("Check your email for a verification code.");
        }
      } else if (authMode === "verify") {
        await confirmSignUp({ username: email, confirmationCode: String(form.get("code") || verificationCode).trim() });
        if (requestId !== authSessionId.current) return;
        setVerificationCode("");
        openAuth("login");
        setAuthError("Email verified. You can now sign in.");
      } else if (authMode === "forgot") {
        const result = await resetPassword({ username: email });
        if (requestId !== authSessionId.current) return;
        setVerificationCode(""); setAuthMode("reset");
        setAuthError(result.nextStep.resetPasswordStep === "CONFIRM_RESET_PASSWORD_WITH_CODE" ? "Check your email for a password reset code." : "Follow the instructions sent to your email.");
      } else if (authMode === "reset") {
        await confirmResetPassword({ username: email, confirmationCode: String(form.get("code") || verificationCode).trim(), newPassword: password });
        if (requestId !== authSessionId.current) return;
        setAuthPassword(""); setVerificationCode(""); openAuth("login");
        setAuthError("Password updated. Sign in with your new password.");
      } else {
        const result = await signIn({ username: email, password });
        if (requestId !== authSessionId.current) return;
        if (result.nextStep.signInStep === "CONFIRM_SIGN_UP") {
          setVerificationCode("");
          openAuth("verify");
          setAuthError("Verify your email to finish creating your account.");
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
        if (requestId !== authSessionId.current) return;
        setToken(jwt);
        setUser(resolvedName);
        setUserId(current.userId);
        setProfileName(resolvedName);
        setProfileEmail(resolvedEmail);
        try {
          await createProfile(jwt, { name: resolvedName, email: resolvedEmail });
          if (typeof window !== "undefined") window.sessionStorage.removeItem(PENDING_NAME_KEY);
          if (typeof window !== "undefined") window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
          setProfileRetry(null);
        } catch {
          setProfileRetry({ userId: current.userId, name: resolvedName });
          if (typeof window !== "undefined") window.sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify({ userId: current.userId, name: resolvedName }));
          setMessage("You are signed in, but account setup is incomplete. Retry profile setup to finish.");
        }
        setMode("dashboard");
        router.replace("/app");
      }
    } catch (e) {
      if (requestId === authSessionId.current && authMode === submittedMode) {
        if (submittedMode === "login" && cognitoErrorName(e) === "UserNotConfirmedException") {
          setVerificationCode("");
          openAuth("verify");
          setAuthError("Verify your email to finish creating your account.");
        } else if (submittedMode === "signup" && isPasswordPolicyError(e)) setAuthFieldError(errorText(e));
        else setAuthError(errorText(e));
        if (submittedMode === "verify") setAuthFieldError("Check the code and try again.");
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
        setMessage("The pending profile belonged to a different account and was discarded.");
        return;
      }
      const attributes = await fetchUserAttributes().catch(() => ({ email: "" }));
      await createProfile(token, { name: profileRetry.name, email: attributes.email || current.username });
      if (typeof window !== "undefined") window.sessionStorage.removeItem(PENDING_NAME_KEY);
      if (typeof window !== "undefined") window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
      setProfileRetry(null);
      setMessage("Your account profile is ready.");
    } catch (error) {
      setMessage(`Your account is signed in, but profile setup could not finish. ${errorText(error)}`);
    } finally { setBusy(false); }
  }

  async function submitGroup(form: FormData) {
    if (demo) { setMessage("This is a read-only demo. Group changes are not saved."); return; }
    if (mode === "create") {
      const minVal = Number(form.get("minBudget"));
      const maxVal = Number(form.get("maxBudget"));
      if (!Number.isInteger(minVal) || !Number.isInteger(maxVal) || minVal < 0 || maxVal < minVal) {
        setMessage("Budgets must be whole numbers and maximum must be at least the minimum.");
        return;
      }
    }
    if (actionLock.current) return;
    setBusy(true); setMessage("");
    try {
      if (mode === "create") {
        const result = await groupsApi.create(token, {
          name: String(form.get("name") || "").trim(),
          budgetMin: Number(form.get("minBudget")),
          budgetMax: Number(form.get("maxBudget")),
          exchangeDate: String(form.get("exchangeDate") || ""),
        });
        const group = result.group;
        setMessage(`Group created${group.inviteCode ? ` · Invite code: ${group.inviteCode}` : ""}`);
        setMode("dashboard");
        await loadGroups();
      } else {
        const code = String(form.get("code") || "").trim().toUpperCase();
        if (!code) { setMessage("Enter the invitation code."); return; }
        await groupsApi.joinByCode(token, code);
        setMessage("You joined the group.");
        setMode("dashboard");
        await loadGroups();
      }
    } catch (e) { reportError(e); } finally { setBusy(false); }
  }

  async function logout() {
    try { if (!demo) await signOut(); }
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
    setDemo(false); setToken(""); setUser(""); setUserId(""); setProfileName(""); setProfileEmail("");
    setGroups([]); setSelected(null); setAssignment(null); setMode("home");
  }
  function reportError(error: unknown) {
    setMessage(errorText(error));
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
    if (demo) { setSelected(group); hydrateFromGroup(group); setMode("detail"); return; }
    setBusy(true); setMessage("");
    try {
      const details = await groupsApi.get(token, group.id);
      if (requestId !== groupRequestId.current || activeGroupId.current !== group.id) return;
      setSelected(details);
      hydrateFromGroup(details);
      setMode("detail");
    } catch (error) { if (requestId === groupRequestId.current && activeGroupId.current === group.id) reportError(error); }
    finally { if (requestId === groupRequestId.current) setBusy(false); }
  }
  async function runAction<T>(action: () => Promise<T>, success: string | ((result: T) => string), opts?: { refreshGroup?: boolean; refreshList?: boolean; goDashboard?: boolean }) {
    if (actionLock.current) return;
    actionLock.current = true; setBusy(true); setMessage("");
    try {
      const result = await action();
      if (opts?.goDashboard) { setSelected(null); setMode("dashboard"); await loadGroups(); }
      else {
        if (opts?.refreshList) await loadGroups();
        if (opts?.refreshGroup && selected) await refreshSelected(selected.id);
      }
      const successText = typeof success === "function" ? success(result) : success;
      setMessage(successText);
      setEffect(successText.startsWith("Draw generated") ? "draw" : "confetti");
      window.setTimeout(() => setEffect(null), successText.startsWith("Draw generated") ? 2600 : 1700);
      return result;
    } catch (e) { reportError(e); } finally { actionLock.current = false; setBusy(false); }
  }
  const goTo = (next: Mode) => {
    if (next !== "home" && !user) { setMode("home"); openAuth("login"); setMessage("Sign in to access your account and exchanges."); return; }
    setMessage(""); setMode(next);
  };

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
        setMessage("Enter both budgets and make sure the maximum is at least the minimum.");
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
    className="min-h-screen overflow-x-hidden bg-[#f7f3e8] text-[#213c31]">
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
    
    {busy && <div className="fixed bottom-5 left-5 z-30 flex items-center gap-2 rounded-full bg-[#245543] px-4 py-2 text-sm text-white"><LoadingSnowflake/> Working on it…</div>}
    {user && <button className="fixed bottom-20 left-5 z-20 rounded-full border border-[#d2c7b1] bg-[#fffdf7] px-4 py-2 text-sm font-semibold text-[#245543] shadow" onClick={() => goTo("profile")}>Profile</button>}
    {mode === "profile" && user && <ProfileScreen username={profileName || user} email={profileEmail} onBack={() => goTo("dashboard")} onLogout={logout}/>}
    <header className="sticky top-0 z-20 border-b border-[#e7ddca] bg-[#fbf8f0]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><button onClick={() => goTo(user ? "dashboard" : "home")} className="flex items-center gap-2 text-left"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#245543] text-[#fffaf0]"><Gift size={20}/></span><span className="font-serif text-xl font-semibold tracking-tight">Secret Santa, <i className="text-[#a34343]">Sorted</i></span></button>
        <nav className="flex items-center gap-2 text-sm">{user ? <><button className="navlink" onClick={() => goTo("dashboard")}>My groups</button><button className="navlink hidden sm:block" onClick={() => goTo("create")}>Create group</button><button className="navlink" title="Sign out" onClick={logout}><LogOut size={17}/></button></> : <><button className="navlink" onClick={() => openAuth("login")}>Log in</button><button className="rounded-full bg-[#245543] px-4 py-2 font-medium text-white hover:bg-[#173d30]" onClick={() => openAuth("signup")}>Get started</button></>}</nav>
      </div>
    </header>
    {!user && mode === "home" && <div className="mx-auto max-w-6xl px-5 pt-6"><button onClick={startDemo} className="rounded-full border border-[#cfc4ad] bg-[#fffdf7] px-5 py-2.5 text-sm font-semibold text-[#245543] hover:border-[#245543]">Explore a read-only demo</button></div>}
    {demo && <div className="border-b border-[#dbc9a9] bg-[#f3e8c9] px-5 py-2 text-center text-sm text-[#594a2b]">Demo preview · read-only sample data · <button className="font-semibold underline" onClick={logout}>Exit demo</button></div>}
    {message && !authMode && <div role="status" className="mx-auto mt-4 max-w-6xl px-5"><div className="rounded-xl border border-[#dbc9a9] bg-[#fffdf7] px-4 py-3 text-sm">{message}{profileRetry && <> <button disabled={busy} className="ml-2 font-semibold text-[#245543] underline disabled:opacity-50" onClick={() => void retryProfileCreation()}>{busy ? "Retrying…" : "Retry profile setup"}</button></>}<button className="float-right text-[#a34343]" onClick={() => setMessage("")}>Dismiss</button></div></div>}

    {mode === "home" && <><section className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[1.05fr_.95fr] md:py-24"><div className="absolute right-[9%] top-10 text-[#b99551]/50"><Snowflake size={24}/></div><div><p className="mb-5 flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-[#a34343]"><Leaf size={15}/> A little less organising, a lot more giving</p><h1 className="max-w-xl font-serif text-5xl leading-[1.08] tracking-tight sm:text-6xl">Make Christmas <span className="text-[#a34343]">feel like Christmas.</span></h1><p className="mt-6 max-w-lg text-lg leading-8 text-[#5c6b60]">Bring your favourite people together, draw names in secret, and make every gift feel thoughtful.</p><div className="mt-8 flex flex-wrap gap-3"><button className="rounded-full bg-[#245543] px-6 py-3 font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#173d30]" onClick={() => openAuth("signup")}>Start your exchange <ArrowRight className="ml-2 inline" size={17}/></button><button className="rounded-full border border-[#cfc4ad] bg-[#fffdf7] px-6 py-3 font-semibold hover:border-[#245543]" onClick={() => openAuth("login")}>I have an account</button></div></div><div className="relative mx-auto flex aspect-square w-full max-w-[430px] items-center justify-center rounded-[48%] bg-[#eee7d7]"><div className="absolute inset-5 rounded-[48%] border border-[#d3c5a8]"/><div className="relative flex h-56 w-56 rotate-[-3deg] items-center justify-center rounded-3xl border border-[#d9c6a5] bg-[#fffaf0] shadow-[0_20px_45px_-22px_#485d48]"><div className="absolute left-1/2 h-full w-8 -translate-x-1/2 bg-[#a34343]"/><div className="absolute top-1/2 h-8 w-full -translate-y-1/2 bg-[#a34343]"/><div className="absolute -top-8 left-1/2 flex -translate-x-1/2 gap-1"><span className="h-14 w-14 rotate-[-32deg] rounded-full border-[9px] border-[#a34343]"/><span className="h-14 w-14 rotate-[32deg] rounded-full border-[9px] border-[#a34343]"/></div><Sparkles className="relative z-10 text-[#fff1cd]" size={28}/></div><span className="absolute bottom-12 left-8 text-[#245543]"><Leaf size={46}/></span><span className="absolute right-8 top-12 text-[#b99551]"><Sparkles size={25}/></span></div></section><section className="border-y border-[#e6ddca] bg-[#fffdf7]"><div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-3">{[{n:"01",t:"Gather your people",d:"Create a group and invite everyone with a simple code."},{n:"02",t:"Set the little details",d:"Choose the date, budget, and any gifting restrictions."},{n:"03",t:"Let the magic happen",d:"Draw names privately and reveal your recipient when ready."}].map(x=><div key={x.n} className="flex gap-4"><span className="font-serif text-2xl text-[#b99551]">{x.n}</span><div><h2 className="font-serif text-xl">{x.t}</h2><p className="mt-2 leading-6 text-[#657167]">{x.d}</p></div></div>)}</div></section></>}

    {authMode && <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#17251f]/50 p-4" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)closeAuth()}}><form action={authSubmit} noValidate className="w-full max-w-md rounded-3xl border border-[#e6ddca] bg-[#fffdf7] p-7 shadow-2xl"><button type="button" disabled={busy} onClick={closeAuth} className="float-right text-xl disabled:opacity-50">×</button><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a34343]">{authMode === "signup" ? "A new tradition" : authMode === "verify" || authMode === "reset" ? "One last step" : authMode === "forgot" ? "Account recovery" : "Welcome back"}</p><h2 className="mt-2 font-serif text-3xl">{authMode === "signup" ? "Create your account" : authMode === "verify" ? "Verify your email" : authMode === "forgot" ? "Reset your password" : authMode === "reset" ? "Choose a new password" : "Sign in"}</h2>{authMode === "signup" && <label className="field-label">Username<input required name="name" value={authName} onChange={e=>setAuthName(e.target.value)} autoComplete="name" placeholder="Alex Rivera" className="field-input"/></label>}<label className="field-label">Email<input required type="email" name="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} autoComplete="email" className="field-input"/></label>{authMode === "login" || authMode === "signup" || authMode === "reset" ? <label className="field-label">{authMode === "reset" ? "New password" : "Password"}<input required minLength={8} type="password" name="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} autoComplete={authMode === "signup" || authMode === "reset"?"new-password":"current-password"} className="field-input"/>{authFieldError && <span role="alert" className="mt-1 block text-sm font-normal text-[#a34343]">{authFieldError}</span>}</label> : null}{(authMode === "verify" || authMode === "reset") && <label className="field-label">{authMode === "reset" ? "Password reset code" : "Verification code"}<input required name="code" value={verificationCode} onChange={e=>setVerificationCode(e.target.value)} className="field-input"/>{authFieldError && <span role="alert" className="mt-1 block text-sm font-normal text-[#a34343]">{authFieldError}</span>}</label>}{authError && <p role="status" className="mt-4 rounded-xl border border-[#e4c8be] bg-[#f8ece8] px-3 py-2 text-sm text-[#8a3a32]">{authError}</p>}<button disabled={busy} className="mt-6 w-full rounded-full bg-[#245543] px-5 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Please wait…" : authMode === "signup" ? "Create account" : authMode === "verify" ? "Verify email" : authMode === "forgot" ? "Send reset code" : authMode === "reset" ? "Update password" : "Log in"}</button><p className="mt-4 text-center text-sm text-[#627065]">{authMode === "login" ? <><button type="button" disabled={busy} className="mb-3 block w-full text-center text-sm font-semibold text-[#245543] disabled:opacity-50" onClick={()=>{setAuthPassword("");openAuth("forgot")}}>Forgot password?</button>New here? <button type="button" disabled={busy} className="font-semibold text-[#245543] disabled:opacity-50" onClick={()=>{setAuthPassword("");setAuthName("");openAuth("signup")}}>Create an account</button></> : authMode === "signup" ? <>Already a member? <button type="button" disabled={busy} className="font-semibold text-[#245543] disabled:opacity-50" onClick={()=>{setAuthPassword("");openAuth("login")}}>Log in</button></> : authMode === "forgot" || authMode === "reset" ? <>Remembered your password? <button type="button" disabled={busy} className="font-semibold text-[#245543] disabled:opacity-50" onClick={()=>openAuth("login")}>Back to log in</button></> : null}</p></form></div>}

    {mode === "dashboard" && <div className="mx-auto max-w-6xl px-5 py-10"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-[#768276]">Your little corner of Christmas</p><h1 className="mt-1 font-serif text-4xl">Hello, {profileName || user.split("@")[0]} <span className="text-[#a34343]">✳</span></h1></div><div className="flex gap-2"><button className="outline-button" onClick={()=>goTo("join")}><Users size={16}/> Join a group</button><button className="solid-button" onClick={()=>goTo("create")}><Plus size={17}/> Create group</button></div></div><div className="mt-10 flex items-center justify-between border-b border-[#d9cfbb] pb-3"><h2 className="font-serif text-2xl">Your exchanges</h2><button className="text-sm text-[#245543] underline" onClick={()=>loadGroups()}>{busy?"Refreshing…":"Refresh"}</button></div>{busy && groups.length===0 ? <p className="py-12 text-center text-[#758075]">Gathering your groups…</p> : groups.length===0 ? <div className="py-16 text-center"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e8eddf] text-[#245543]"><Gift/></div><h3 className="mt-4 font-serif text-2xl">A little room for holiday magic</h3><p className="mt-2 text-[#68766b]">Create an exchange or join one with an invitation code.</p></div> : <div className="mt-5 divide-y divide-[#e2dac8]">{groups.map((g,i)=><button key={g.id} onClick={()=>openGroup(g)} className="group flex w-full flex-wrap items-center justify-between gap-4 py-5 text-left hover:bg-[#fffdf7] sm:px-4"><span className="flex items-center gap-4"><span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${i%2?"bg-[#f4e8e4] text-[#a34343]":"bg-[#e8eddf] text-[#245543]"}`}><Gift/></span><span><strong className="block font-serif text-xl">{g.name}</strong><span className="mt-1 block text-sm text-[#748076]">{formatDate(g.exchangeDate)} · {g.participantCount ?? g.participants?.length ?? "—"} participants</span></span></span><span className="flex items-center gap-5 text-sm"><span className="hidden text-[#69766b] sm:block">{g.budgetMin != null && g.budgetMax != null ? `$${g.budgetMin}–$${g.budgetMax}` : "Budget TBD"}</span><span className="rounded-full bg-[#e8eddf] px-3 py-1 text-xs text-[#245543]">{formatDrawState(g.drawState)}</span><ArrowRight size={17} className="text-[#b99551] transition group-hover:translate-x-1"/></span></button>)}</div>}</div>}

    {(mode === "create" || mode === "join") && <div className="mx-auto max-w-xl px-5 py-14"><button className="text-sm text-[#56705f]" onClick={()=>goTo("dashboard")}>← Back to exchanges</button><h1 className="mt-5 font-serif text-4xl">{mode === "create" ? "Start an exchange" : "Join the gathering"}</h1><p className="mt-2 text-[#68766b]">{mode === "create" ? "Set the scene; you can fine-tune things later." : "Enter the invitation code shared by the organiser."}</p><form action={submitGroup} className="mt-8 rounded-3xl border border-[#e4dac6] bg-[#fffdf7] p-6 sm:p-8">{mode === "create" ? <><label className="field-label">Group name<input required name="name" placeholder="The Johnson family" className="field-input"/></label><div className="grid gap-4 sm:grid-cols-2"><label className="field-label">Minimum budget<input required type="number" min="0" step="1" name="minBudget" placeholder="20" className="field-input"/></label><label className="field-label">Maximum budget<input required type="number" min="0" step="1" name="maxBudget" placeholder="50" className="field-input"/></label></div><label className="field-label">Exchange date<input required type="date" name="exchangeDate" className="field-input"/></label></> : <label className="field-label">Invitation code<input required name="code" autoCapitalize="characters" className="field-input" placeholder="e.g. HOLIDAY-24" autoComplete="off"/></label>}<button disabled={busy} className="solid-button mt-4 w-full justify-center">{busy?"Working…":mode==="create"?"Create group":"Join group"}</button></form></div>}

    {mode === "detail" && selected && <div className="mx-auto max-w-5xl px-5 py-10"><button onClick={()=>goTo("dashboard")} className="text-sm text-[#56705f]">← All exchanges</button><div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm uppercase tracking-[.16em] text-[#a34343]">Your exchange</p><h1 className="mt-1 font-serif text-4xl">{selected.name}</h1></div><span className="rounded-full bg-[#e8eddf] px-4 py-2 text-sm text-[#245543]">{formatDrawState(selected.drawState)}</span></div><div className="mt-7 grid gap-8 md:grid-cols-[1fr_280px]"><section><h2 className="border-b border-[#d9cfbb] pb-3 font-serif text-2xl">The details</h2><div className="grid gap-5 py-5 sm:grid-cols-3"><Info icon={<CalendarDays/>} label="Exchange date" value={selected.exchangeDate?formatDate(selected.exchangeDate):"Not set"}/><Info icon={<Users/>} label="Participants" value={String(selected.participantCount??selected.participants?.length?? "—")}/><Info icon={<Gift/>} label="Gift budget" value={selected.budgetMin!=null?`$${selected.budgetMin} – $${selected.budgetMax}`:"Not set"}/></div><h2 className="mt-5 border-b border-[#d9cfbb] pb-3 font-serif text-2xl">Participants</h2><div className="divide-y divide-[#e7dfd0]">{(selected.participants||[]).map((p,i)=><div key={p.userId || i} className="flex items-center justify-between py-3"><span>{p.name||p.email||"Participant"}</span>{p.userId === selected.organizerId && <span className="rounded-full bg-[#e8eddf] px-2.5 py-0.5 text-xs text-[#245543]">Organiser</span>}</div>)}{!selected.participants?.length&&<p className="py-4 text-sm text-[#738075]">Participant details are not available in the API response.</p>}</div></section><aside className="h-fit rounded-3xl bg-[#e9eddf] p-5"><h3 className="font-serif text-xl">Make it yours</h3><p className="mt-1 text-sm text-[#667366]">A little detail makes the gifting more thoughtful.</p><div className="mt-5 grid gap-2"><Action label="My wishlist" onClick={()=>goTo("wishlist")}/><Action label="My restrictions" onClick={()=>goTo("restrictions")}/>{(selected.isOrganizer || demo) && <Action label="Group settings" onClick={()=>goTo("settings")}/>}<Action label="Reveal my recipient" onClick={async()=>{const value=await runAction(()=>groupsApi.assignment(token,selected.id),"Your assignment is ready.",{refreshGroup:true});if(value){setAssignment(value as Assignment);goTo("assignment")}}}/>{!selected.isOrganizer && <button className="rounded-xl border border-[#c9d1c2] px-4 py-3 text-left text-sm font-medium text-[#a34343] hover:bg-white" onClick={async()=>{if(confirm("Leave this exchange?"))await runAction(()=>groupsApi.leave(token,selected.id),"You left the group.",{goDashboard:true})}}>Leave group</button>}{(selected.inviteCode)&&<div className="mt-2 space-y-2 rounded-xl border border-[#d7c9a8] bg-[#fffaf0] p-3 text-sm"><div>Invite code <strong className="block text-lg tracking-widest">{selected.inviteCode}</strong></div></div>}</div></aside></div>{(selected.isOrganizer || demo) && <div className="mt-10 border-t border-[#d9cfbb] pt-5"><p className="text-sm font-medium text-[#718072]">Organiser draw management</p><div className="mt-3 flex flex-wrap items-center gap-3"><button disabled={busy || isDrawLocked} className="rounded-full bg-[#a34343] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#873838] disabled:opacity-50" onClick={()=>{if(confirm("Start the draw now? Participants will not be able to change wishlists or restrictions afterwards."))void runAction(()=>groupsApi.draw(token,selected.id),(res)=>`Draw generated successfully (v${res.drawVersion ?? 1}${res.participantCount ? `, ${res.participantCount} participants` : ""}).`,{refreshGroup:true,refreshList:true})}}>Start Secret Santa draw</button></div>{removableParticipants.length > 0 && <div className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-[#e4dac6] bg-[#fffdf7] p-4"><label className="min-w-[180px] flex-1 text-xs font-semibold uppercase tracking-wider text-[#778276]">Participant dropout<select value={dropoutTarget} onChange={e=>setDropoutTarget(e.target.value)} className="field-input mt-1"><option value="">Select a participant…</option>{removableParticipants.map(p=><option key={p.userId} value={p.userId}>{p.name}</option>)}</select></label><label className="min-w-[180px] flex-1 text-xs font-semibold uppercase tracking-wider text-[#778276]">Reason (optional)<input value={dropoutReason} onChange={e=>setDropoutReason(e.target.value)} placeholder="Unable to participate" className="field-input mt-1"/></label><button disabled={busy || !dropoutTarget} className="rounded-full border border-[#d8c5bd] px-5 py-2.5 text-sm font-semibold text-[#a34343] disabled:opacity-50" onClick={()=>{const chosen=removableParticipants.find(p=>p.userId===dropoutTarget);if(chosen && confirm(`Remove ${chosen.name} from this exchange? If someone has already revealed their match, the round will be frozen.`))void runAction(()=>groupsApi.dropout(token,selected.id,dropoutTarget,dropoutReason),(res)=>res.status==="FROZEN"?"Participant removed. Because someone already revealed their match, this round is now FROZEN.":res.status==="REGENERATED"?`Participant removed. A new sealed draw (v${res.drawVersion ?? "?"}) was generated.`:res.status==="REGENERATION_FAILED"?"Participant removed, but no valid redraw exists. Adjust restrictions or participants and draw again.":"Participant removed.",{refreshGroup:true,refreshList:true})}}>Handle dropout</button></div>}</div>}</div>}

    {(mode === "wishlist" || mode === "settings") && selected && <div className="mx-auto max-w-xl px-5 py-12"><button className="text-sm text-[#56705f]" onClick={()=>goTo("detail")}>← {selected.name}</button><h1 className="mt-5 font-serif text-4xl">{mode === "wishlist"?"My wishlist":"Group settings"}</h1><p className="mt-2 text-[#68766b]">{mode === "wishlist"?"Your wishlist is private until the draw reveals it to your Secret Santa.":"Update exchange details before the draw begins."}</p>{isDrawLocked && <p className="mt-4 rounded-xl border border-[#e4c8be] bg-[#f8ece8] px-4 py-2.5 text-sm text-[#8a3a32]">Changes are locked because the draw has already started.</p>}<form className="mt-7 rounded-3xl border border-[#e4dac6] bg-[#fffdf7] p-6" onSubmit={async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);let operation:Promise<unknown>;if(mode==="wishlist"){operation=groupsApi.wishlist(token,selected.id,{wishlist:String(fd.get("items")).split("\n").map(x=>x.trim()).filter(Boolean),interests:String(fd.get("interests")).split(",").map(x=>x.trim()).filter(Boolean),dislikes:String(fd.get("dislikes")).split(",").map(x=>x.trim()).filter(Boolean)});}else{const deadlineRaw=String(fd.get("deadline")||"").trim();operation=groupsApi.settings(token,selected.id,{budgetMin:Number(fd.get("minBudget")),budgetMax:Number(fd.get("maxBudget")),exchangeDate:String(fd.get("exchangeDate")||""),...(deadlineRaw?{deadline:deadlineRaw}:{})});}await runAction(()=>operation,"Changes saved.",{refreshGroup:true,refreshList:mode==="settings"})}}>
      {mode==="wishlist"?<><label className="field-label">Gift ideas <span className="font-normal text-[#778276]">(one per line)</span><textarea name="items" rows={4} value={wishlist.items} onChange={e=>setWishlist(current=>({...current,items:e.target.value}))} disabled={isDrawLocked} className="field-input" placeholder="A book by my favourite author&#10;A cosy wool scarf"/></label><label className="field-label">Interests <span className="font-normal text-[#778276]">(comma separated)</span><input name="interests" value={wishlist.interests} onChange={e=>setWishlist(current=>({...current,interests:e.target.value}))} disabled={isDrawLocked} className="field-input" placeholder="Gardening, coffee, hiking"/></label><label className="field-label">Things I dislike<input name="dislikes" value={wishlist.dislikes} onChange={e=>setWishlist(current=>({...current,dislikes:e.target.value}))} disabled={isDrawLocked} className="field-input" placeholder="Scented candles"/></label></>:<><label className="field-label">Group name<input required name="name" defaultValue={selected.name} className="field-input" readOnly/><p className="text-xs text-[#778276]">Group name cannot be changed after creation.</p></label><div className="grid grid-cols-2 gap-3"><label className="field-label">Minimum budget<input type="number" min="0" step="1" name="minBudget" disabled={isDrawLocked} defaultValue={selected.budgetMin} className="field-input"/></label><label className="field-label">Maximum budget<input type="number" min="0" step="1" name="maxBudget" disabled={isDrawLocked} defaultValue={selected.budgetMax} className="field-input"/></label></div><label className="field-label">Exchange date<input type="date" name="exchangeDate" disabled={isDrawLocked} defaultValue={selected.exchangeDate?.slice(0,10)} className="field-input"/></label><label className="field-label">Deadline (optional)<input type="date" name="deadline" disabled={isDrawLocked} defaultValue={selected.deadline?.slice(0,10)} className="field-input"/></label></>}<button disabled={busy || isDrawLocked} className="solid-button mt-4 w-full justify-center disabled:opacity-50">{busy?"Saving…":"Save changes"}</button></form></div>}

    {mode === "restrictions" && selected && <div className="mx-auto max-w-xl px-5 py-12"><button className="text-sm text-[#56705f]" onClick={()=>goTo("detail")}>← {selected.name}</button><h1 className="mt-5 font-serif text-4xl">My restrictions</h1><p className="mt-2 text-[#68766b]">Select participants you should not be matched with. Choices are saved by participant ID.</p><RestrictionPicker group={selected} currentUserId={userId} token={token} demo={demo} selected={restrictionDraft} setSelected={setRestrictionDraft} onMessage={setMessage} onExpired={() => reportError(new AuthExpiredError())} onSaved={() => refreshSelected(selected.id)}/></div>}

    {mode === "assignment" && <div className="mx-auto max-w-xl px-5 py-16 text-center"><button onClick={()=>goTo("detail")} className="float-left text-sm text-[#56705f]">← Back to group</button><div className="mx-auto mt-14 flex h-40 w-40 items-center justify-center rounded-full bg-[#e9eddf] text-[#a34343]"><Gift size={72}/></div><p className="mt-8 text-xs font-bold uppercase tracking-[.2em] text-[#a34343]">Just for your eyes</p><h1 className="mt-2 font-serif text-4xl">Your Secret Santa recipient</h1><p className="mt-5 rounded-3xl border border-[#e4dac6] bg-[#fffdf7] p-8 text-xl">{assignmentText(assignment)}</p><p className="mt-4 text-sm text-[#708073]">Keep it under wraps — this is your secret.</p></div>}
    {user && <footer className="mt-16 border-t border-[#e5ddcc] py-7 text-center text-xs text-[#758075]">Made for a little more joy this Christmas <span className="text-[#a34343]">✳</span></footer>}
  </main>;
}
function errorText(e: unknown) { return e instanceof Error ? e.message : "Something went wrong. Please try again."; }
function assignmentText(value: Assignment | null): string { if (!value) return "Assignment response received, but the recipient field is not documented by the backend yet."; return value.recipient.name || "Assignment received; recipient name unavailable."; }
function Info({icon,label,value}:{icon:React.ReactNode;label:string;value:string}){return <div><span className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#778276]">{icon}{label}</span><p className="mt-2 font-medium">{value}</p></div>}
function Action({label,onClick}:{label:string;onClick:()=>void}){return <button onClick={onClick} className="rounded-xl bg-[#fffdf7] px-4 py-3 text-left text-sm font-medium hover:bg-white">{label} <ArrowRight className="float-right" size={16}/></button>}
function ProfileScreen({username,email,onBack,onLogout}:{username:string;email:string;onBack:()=>void;onLogout:()=>void}){return <div className="fixed inset-0 z-30 overflow-y-auto bg-[#f7f3e8] px-5 py-12"><div className="mx-auto max-w-xl"><button onClick={onBack} className="text-sm text-[#56705f]">← Back to dashboard</button><p className="mt-8 text-xs font-bold uppercase tracking-[.16em] text-[#a34343]">Your account</p><h1 className="mt-2 font-serif text-4xl">Profile</h1><section className="mt-7 rounded-3xl border border-[#e4dac6] bg-[#fffdf7] p-6"><div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e8eddf] font-serif text-2xl text-[#245543]">{username.charAt(0).toUpperCase()}</div><dl className="mt-6 space-y-5"><div><dt className="text-xs uppercase tracking-wider text-[#778276]">Username</dt><dd className="mt-1 font-medium">{username}</dd></div><div><dt className="text-xs uppercase tracking-wider text-[#778276]">Email</dt><dd className="mt-1 font-medium">{email || "Not available"}</dd></div></dl><button onClick={onLogout} className="mt-6 rounded-full border border-[#d8c5bd] px-5 py-2.5 font-semibold text-[#a34343] hover:bg-[#f8ece8]">Sign out</button></section></div></div>}
export default function Home() { return <SecretSantaApplication />; }
