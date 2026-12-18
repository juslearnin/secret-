import { fetchAuthSession } from "aws-amplify/auth";

export type Participant = { id?: string; name?: string; email?: string };
export type Group = {
  id: string;
  name: string;
  organizer?: string;
  exchangeDate?: string;
  minBudget?: number;
  maxBudget?: number;
  participantCount?: number;
  participants?: Participant[];
  drawStatus?: string;
  invitationCode?: string;
};
export type GroupSettings = Pick<Group, "name" | "minBudget" | "maxBudget" | "exchangeDate">;
export type Wishlist = { items: string[]; interests: string[]; dislikes: string[] };
export type GroupRestrictions = { restrictions: string[] };
export type CreateGroup = GroupSettings;

export class AuthExpiredError extends Error {
  constructor(message = "Your session has expired. Please sign in again.") { super(message); this.name = "AuthExpiredError"; }
}

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

async function currentAccessToken() {
  const session = await fetchAuthSession().catch(() => { throw new AuthExpiredError(); });
  const token = session.tokens?.accessToken?.toString();
  if (!token) throw new AuthExpiredError();
  return token;
}

export async function api<T>(path: string, token: string, method = "GET", body?: unknown): Promise<T> {
  if (token === "DEMO") throw new Error("Demo preview is read-only. Sign in with a configured Cognito account to make changes.");
  if (!baseUrl) throw new Error("API configuration is missing. Set NEXT_PUBLIC_API_BASE_URL.");
  const jwt = await currentAccessToken();
  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
      method,
      headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error("Could not reach the service. Check your connection and try again.");
  }
  const text = await response.text();
  let payload: unknown;
  try { payload = text ? JSON.parse(text) : undefined; } catch { payload = text; }
  if (!response.ok) {
    if (response.status === 401) throw new AuthExpiredError("Your session is no longer authorized. Please sign in again.");
    if (response.status === 403) throw new Error("You do not have permission to perform this action.");
    const message = typeof payload === "object" && payload && "message" in payload ? String(payload.message) : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return payload as T;
}

export const groupsApi = {
  list: (token: string) => api<Group[] | { groups: Group[] }>("/groups", token),
  get: (token: string, id: string) => api<Group>(`/groups/${encodeURIComponent(id)}`, token),
  create: (token: string, data: CreateGroup) => api<Group>("/groups", token, "POST", data),
  join: (token: string, invitationCode: string) => api(`/groups/${encodeURIComponent(invitationCode)}/join`, token, "POST", {}),
  leave: (token: string, id: string) => api(`/groups/${encodeURIComponent(id)}/leave`, token, "POST", {}),
  settings: (token: string, id: string, data: unknown) => api(`/groups/${encodeURIComponent(id)}/settings`, token, "PUT", data),
  wishlist: (token: string, id: string, data: Wishlist) => api(`/groups/${encodeURIComponent(id)}/wishlist`, token, "PUT", data),
  restrictions: (token: string, id: string, data: GroupRestrictions) => api(`/groups/${encodeURIComponent(id)}/restrictions`, token, "PUT", data),
  draw: (token: string, id: string) => api(`/groups/${encodeURIComponent(id)}/draw`, token, "POST", {}),
  assignment: (token: string, id: string) => api(`/groups/${encodeURIComponent(id)}/assignment`, token),
  dropout: (token: string, id: string) => api(`/groups/${encodeURIComponent(id)}/dropout`, token, "POST", {}),
};

export const createProfile = (token: string, data: { email: string }) => api("/auth/profile", token, "POST", data);
