import { fetchAuthSession } from "aws-amplify/auth";

export type Participant = { userId?: string; name?: string; email?: string };
export type MyGroupData = {
  wishlist: string[];
  interests: string[];
  dislikes: string[];
  restrictions: string[];
};
export type Group = {
  id: string;
  name: string;
  organizerId?: string;
  exchangeDate?: string;
  budgetMin?: number;
  budgetMax?: number;
  deadline?: string;
  status?: string;
  drawVersion?: number;
  drawState?: string;
  participantCount?: number;
  participants?: Participant[];
  isOrganizer?: boolean;
  membershipStatus?: string;
  inviteCode?: string;
  myData?: MyGroupData;
};
export type GroupSettings = {
  budgetMin?: number;
  budgetMax?: number;
  exchangeDate?: string;
  deadline?: string;
};
export type CreateGroup = {
  name: string;
  budgetMin: number;
  budgetMax: number;
  exchangeDate: string;
};
export type Wishlist = {
  wishlist: string[];
  interests: string[];
  dislikes: string[];
};
export type GroupRestrictions = { restrictedUsers: string[] };
export type Assignment = {
  groupId: string;
  drawVersion: number;
  recipient: {
    userId: string;
    name: string;
    wishlist: string[];
    interests: string[];
    dislikes: string[];
  };
};
export type ApiEnvelopeError = { code: string; message: string };

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export class AuthExpiredError extends Error {
  constructor(message = "Your session has expired. Please sign in again.") {
    super(message);
    this.name = "AuthExpiredError";
  }
}

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

function buildApiUrl(path: string): string {
  if (!baseUrl) {
    throw new Error("API configuration is missing. Set NEXT_PUBLIC_API_BASE_URL.");
  }
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

async function currentAccessToken(): Promise<string> {
  const session = await fetchAuthSession().catch(() => {
    throw new AuthExpiredError();
  });
  const token = session.tokens?.accessToken?.toString();
  if (!token) throw new AuthExpiredError();
  return token;
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

function extractError(payload: unknown, fallbackCode: string, fallbackMessage: string): ApiEnvelopeError {
  if (typeof payload === "object" && payload !== null) {
    const obj = payload as Record<string, unknown>;
    if (typeof obj.error === "object" && obj.error !== null) {
      const err = obj.error as Record<string, unknown>;
      return {
        code: typeof err.code === "string" && err.code ? err.code : fallbackCode,
        message: typeof err.message === "string" && err.message ? err.message : fallbackMessage,
      };
    }
    if (typeof obj.message === "string" && obj.message) {
      return { code: fallbackCode, message: obj.message };
    }
  }
  return { code: fallbackCode, message: fallbackMessage };
}

async function request(path: string, token: string, method = "GET", body?: unknown): Promise<unknown> {
  const url = buildApiUrl(path);
  const jwt = await currentAccessToken();
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error("Could not reach the service. Check your connection and try again.");
  }
  const text = await response.text();
  let payload: unknown;
  try {
    payload = text ? JSON.parse(text) : undefined;
  } catch {
    payload = text;
  }
  if (!response.ok) {
    const err = extractError(payload, `HTTP_${response.status}`, `Request failed (${response.status})`);
    if (response.status === 401) {
      throw new AuthExpiredError(err.message || "Your session is no longer authorized. Please sign in again.");
    }
    if (response.status === 403) {
      throw new ApiError(
        err.code,
        extractError(payload, "FORBIDDEN", "You do not have permission to perform this action.").message,
        403
      );
    }
    throw new ApiError(err.code, err.message, response.status);
  }
  if (typeof payload === "object" && payload !== null && "success" in payload) {
    const obj = payload as Record<string, unknown>;
    if (obj.success === false) {
      const err = extractError(payload, "REQUEST_FAILED", "Request failed");
      throw new ApiError(err.code, err.message, response.status);
    }
    return Object.fromEntries(Object.entries(obj).filter(([k]) => k !== "success"));
  }
  return payload;
}

function mapGroup(raw: Record<string, unknown>): Group {
  const myDataRaw =
    raw.myData && typeof raw.myData === "object" ? (raw.myData as Record<string, unknown>) : undefined;
  return {
    id: String(raw.groupId ?? raw.id ?? ""),
    name: String(raw.name ?? ""),
    organizerId: raw.organizerId ? String(raw.organizerId) : undefined,
    exchangeDate: raw.exchangeDate ? String(raw.exchangeDate) : undefined,
    budgetMin: raw.budgetMin !== undefined ? Number(raw.budgetMin) : undefined,
    budgetMax: raw.budgetMax !== undefined ? Number(raw.budgetMax) : undefined,
    deadline: raw.deadline ? String(raw.deadline) : undefined,
    status: raw.status ? String(raw.status) : undefined,
    drawVersion: raw.drawVersion !== undefined ? Number(raw.drawVersion) : undefined,
    drawState: raw.drawState ? String(raw.drawState) : undefined,
    participantCount: raw.participantCount !== undefined ? Number(raw.participantCount) : undefined,
    participants: Array.isArray(raw.participants)
      ? raw.participants.map((item) => {
          const p = item as Record<string, unknown>;
          return {
            userId: p.userId ? String(p.userId) : undefined,
            name: p.name ? String(p.name) : undefined,
            email: p.email ? String(p.email) : undefined,
          };
        })
      : undefined,
    isOrganizer: raw.isOrganizer !== undefined ? Boolean(raw.isOrganizer) : undefined,
    membershipStatus: raw.membershipStatus ? String(raw.membershipStatus) : undefined,
    inviteCode: raw.inviteCode ? String(raw.inviteCode) : undefined,
    myData: myDataRaw
      ? {
          wishlist: toStringArray(myDataRaw.wishlist),
          interests: toStringArray(myDataRaw.interests),
          dislikes: toStringArray(myDataRaw.dislikes),
          restrictions: toStringArray(myDataRaw.restrictions),
        }
      : undefined,
  };
}

export async function api<T>(path: string, token: string, method = "GET", body?: unknown): Promise<T> {
  return (await request(path, token, method, body)) as T;
}

// All 12 documented API routes (API_CONTRACT.md)
export const groupsApi = {
  list: async (token: string) => {
    const result = await api<{ groups?: Record<string, unknown>[] }>("/groups", token);
    return { groups: (result.groups || []).map(mapGroup) };
  },
  get: async (token: string, id: string) => {
    const result = await api<Record<string, unknown>>(`/groups/${encodeURIComponent(id)}`, token);
    return mapGroup(result);
  },
  create: async (token: string, data: CreateGroup) => {
    const result = await api<{ message?: string; group: Record<string, unknown> }>("/groups", token, "POST", data);
    return { message: result.message, group: mapGroup(result.group) };
  },
  joinByCode: async (token: string, inviteCode: string) => {
    const match = await api<{ groupId?: string }>(
      `/groups/lookup?inviteCode=${encodeURIComponent(inviteCode)}`,
      token
    );
    if (!match.groupId) throw new Error("No group was found for that invitation code.");
    return api<{ message?: string; groupId?: string; userId?: string; status?: string }>(
      `/groups/${encodeURIComponent(match.groupId)}/join`,
      token,
      "POST",
      { inviteCode }
    );
  },
  leave: (token: string, id: string) =>
    api<{ message?: string; groupId?: string; status?: string }>(
      `/groups/${encodeURIComponent(id)}/leave`,
      token,
      "POST",
      {}
    ),
  settings: (token: string, id: string, data: GroupSettings) =>
    api<{ message?: string; group?: Record<string, unknown> }>(
      `/groups/${encodeURIComponent(id)}/settings`,
      token,
      "PUT",
      data
    ),
  wishlist: (token: string, id: string, data: Wishlist) =>
    api<{ message?: string; wishlist?: string[]; interests?: string[]; dislikes?: string[] }>(
      `/groups/${encodeURIComponent(id)}/wishlist`,
      token,
      "PUT",
      data
    ),
  restrictions: (token: string, id: string, data: GroupRestrictions) =>
    api<{ message?: string; restrictedUsers?: string[] }>(
      `/groups/${encodeURIComponent(id)}/restrictions`,
      token,
      "PUT",
      data
    ),
  draw: (token: string, id: string) =>
    api<{ message?: string; groupId?: string; drawVersion?: number; status?: string; participantCount?: number }>(
      `/groups/${encodeURIComponent(id)}/draw`,
      token,
      "POST",
      {}
    ),
  transfer: (token: string, id: string, newOrganizerId: string) =>
    api<{ message?: string; groupId?: string; organizerId?: string }>(
      `/groups/${encodeURIComponent(id)}/transfer`,
      token,
      "POST",
      { userId: newOrganizerId }
    ),
  remove: (token: string, id: string) =>
    api<{ message?: string; groupId?: string }>(`/groups/${encodeURIComponent(id)}`, token, "DELETE"),
  assignment: (token: string, id: string) => api<Assignment>(`/groups/${encodeURIComponent(id)}/assignment`, token),
  dropout: (token: string, id: string, targetUserId: string, reason?: string) =>
    api<{ message?: string; groupId?: string; drawVersion?: number; status?: string }>(
      `/groups/${encodeURIComponent(id)}/dropout`,
      token,
      "POST",
      { userId: targetUserId, reason: reason || "" }
    ),
};

export const createProfile = (token: string, data: { name: string; email: string }) =>
  api<{ message?: string; user?: { userId: string; name: string; email: string } }>("/auth/profile", token, "POST", data);
