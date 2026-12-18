export type Group = {
  id: string;
  name: string;
  organizer?: string;
  exchangeDate?: string;
  minBudget?: number;
  maxBudget?: number;
  participantCount?: number;
  participants?: Array<{ name?: string; email?: string }>;
  drawStatus?: string;
  invitationCode?: string;
};

export type Wishlist = { items: string[]; interests: string[]; dislikes: string[] };

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function api<T>(path: string, token: string, method = "GET", body?: unknown): Promise<T> {
  if (token === "DEMO") throw new Error("Demo preview is read-only. Sign in with a configured Cognito account to make changes.");
  if (!baseUrl) throw new Error("API configuration is missing. Set NEXT_PUBLIC_API_BASE_URL.");
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  let payload: unknown;
  try { payload = text ? JSON.parse(text) : undefined; } catch { payload = text; }
  if (!response.ok) {
    const message = typeof payload === "object" && payload && "message" in payload ? String(payload.message) : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return payload as T;
}

export const groupsApi = {
  list: (token: string) => api<Group[] | { groups: Group[] }>("/groups", token),
  get: (token: string, id: string) => api<Group>(`/groups/${encodeURIComponent(id)}`, token),
  create: (token: string, data: unknown) => api<Group>("/groups", token, "POST", data),
  join: (token: string, code: string) => api("/groups/join", token, "POST", { invitationCode: code }),
  leave: (token: string, id: string) => api(`/groups/${encodeURIComponent(id)}/leave`, token, "POST", {}),
  settings: (token: string, id: string, data: unknown) => api(`/groups/${encodeURIComponent(id)}/settings`, token, "PUT", data),
  wishlist: (token: string, id: string, data: Wishlist) => api(`/groups/${encodeURIComponent(id)}/wishlist`, token, "PUT", data),
  restrictions: (token: string, id: string, data: unknown) => api(`/groups/${encodeURIComponent(id)}/restrictions`, token, "PUT", data),
  draw: (token: string, id: string) => api(`/groups/${encodeURIComponent(id)}/draw`, token, "POST", {}),
  assignment: (token: string, id: string) => api(`/groups/${encodeURIComponent(id)}/assignment`, token),
  dropout: (token: string, id: string) => api(`/groups/${encodeURIComponent(id)}/dropout`, token, "POST", {}),
};

export const joinGroup = (token: string, id: string) => api(`/groups/${encodeURIComponent(id)}/join`, token, "POST", {});
export const createProfile = (token: string, data: unknown) => api("/auth/profile", token, "POST", data);
