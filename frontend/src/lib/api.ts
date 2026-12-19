/** Same-origin proxy to the API (see next.config.ts). */
const API_BASE = "/api";

/** Fired on window when the session can no longer be renewed. */
export const SESSION_EXPIRED_EVENT = "leela:session-expired";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/*
  The access token is short-lived and kept only in memory, never in
  localStorage, so injected scripts can't lift a long-lived credential.
  The refresh token is an httpOnly cookie that JavaScript can't read;
  the server rotates it on every refresh and can revoke it.
*/
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/** FastAPI returns `detail` as a string, or a list of validation errors. */
async function errorMessage(response: Response): Promise<string> {
  try {
    const body = await response.json();
    const detail = body?.detail;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail) && detail[0]?.msg) {
      const field = detail[0].loc?.slice(-1)[0];
      return field ? `${field}: ${detail[0].msg}` : detail[0].msg;
    }
  } catch {
    // Body was not JSON.
  }

  return `Request failed (${response.status})`;
}

let refreshing: Promise<boolean> | null = null;

// Remembers whether this browser has a session, so a signed-out visit
// doesn't call /auth/refresh just to get a 401. "1" signed in, "0" signed
// out; missing means unknown (e.g. signed in before this was added), and
// then the refresh is tried once.
const SESSION_HINT = "leela:session";

export function setSessionHint(signedIn: boolean) {
  try {
    localStorage.setItem(SESSION_HINT, signedIn ? "1" : "0");
  } catch {
    // Storage can be unavailable (private mode); the hint is optional.
  }
}

export function mightHaveSession(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT) !== "0";
  } catch {
    return true;
  }
}

/**
 * Get a new access token using the refresh cookie. Concurrent callers
 * share one request, so the cookie is rotated once.
 */
export function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        accessToken = null;
        setSessionHint(false);
        return false;
      }

      accessToken = (await response.json()).access_token;
      setSessionHint(true);
      return true;
    } catch {
      return false;
    }
  })().finally(() => {
    refreshing = null;
  });

  return refreshing;
}

function send(endpoint: string, options: RequestInit) {
  return fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: "same-origin",
    headers: {
      ...(options.body instanceof Blob ? {} : { "Content-Type": "application/json" }),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...options.headers,
    },
  });
}

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  let response = await send(endpoint, options);

  if (response.status === 401 && !endpoint.startsWith("/auth/")) {
    if (await refreshSession()) {
      response = await send(endpoint, options);
    } else {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, await errorMessage(response));
  }

  // 204 No Content (e.g. DELETE) has no body to parse.
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function messageFrom(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}
