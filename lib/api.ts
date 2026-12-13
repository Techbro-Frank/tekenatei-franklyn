/**
 * Client for the Tekenatei Franklyn API (the NestJS app in backend/).
 * Requests include the httpOnly session cookie, which JavaScript never sees.
 */
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "development" ? "http://localhost:3001" : "https://api.tekenateifranklyn.tech");

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: "include",
      ...rest,
      headers: { ...(json !== undefined && { "Content-Type": "application/json" }), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message[0] : data?.message;
    throw new ApiError(res.status, typeof msg === "string" ? msg : "Something went wrong. Please try again.");
  }
  return data as T;
}

export interface OfficeUser {
  id: string;
  email: string;
  name: string;
}

export interface InboxMessage {
  id: string;
  name: string;
  email: string;
  organisation: string | null;
  topic: string;
  body: string;
  read: boolean;
  createdAt: string;
}
