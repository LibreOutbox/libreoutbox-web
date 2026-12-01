import { type z } from "zod";

import { getClientRuntimeEnv } from "@/config/runtime-env";
import { buildLoginHref, currentLocationReturnTo } from "@/lib/auth/return-to";

import { readCookie } from "./cookies";
import { ApiError, NETWORK_ERROR_CODE, toApiError } from "./errors";
import { getWorkspaceId } from "./workspace-store";

export const CSRF_COOKIE_NAME = "XSRF-TOKEN";
export const CSRF_HEADER_NAME = "X-XSRF-TOKEN";
export const WORKSPACE_HEADER_NAME = "X-Workspace-Id";
export const CSRF_PATH = "/api/v1/auth/csrf";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue | readonly QueryValue[]>;

export type ApiRequestOptions<T> = {
  method?: HttpMethod;
  body?: unknown;
  query?: Query;
  /** Send `X-Workspace-Id` (default true). Identity and setup endpoints are not workspace-scoped. */
  workspaceScoped?: boolean;
  /** Workspace to send instead of the selected one (SWR passes the workspace from its key). */
  workspaceId?: string | null;
  /** Redirect to the login page on `401` (default true). Auth forms handle `401` themselves. */
  redirectOnUnauthorized?: boolean;
  /** Validate the JSON response. Use it where a malformed response would be unsafe or confusing. */
  schema?: z.ZodType<T>;
  signal?: AbortSignal;
};

/** One shared CSRF bootstrap/refresh at a time: concurrent requests wait for the same response. */
let csrfRequest: Promise<void> | null = null;

/** Builds an absolute API URL. `path` is the full API path from the OpenAPI document (`/api/v1/...`). */
export function buildApiUrl(path: string, query?: Query): string {
  const { apiUrl } = getClientRuntimeEnv();
  const url = new URL(`${apiUrl}${path.startsWith("/") ? path : `/${path}`}`);

  for (const [key, entry] of Object.entries(query ?? {})) {
    const values: readonly QueryValue[] = Array.isArray(entry) ? entry : [entry as QueryValue];

    for (const value of values) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.append(key, String(value));
      }
    }
  }

  return url.toString();
}

function refreshCsrfCookie(): Promise<void> {
  csrfRequest ??= fetch(buildApiUrl(CSRF_PATH), {
    credentials: "include",
    headers: { Accept: "application/json" },
  })
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      csrfRequest = null;
    });

  return csrfRequest;
}

/**
 * Returns the `XSRF-TOKEN` cookie, fetching it first when it is missing or when `force` is set. The
 * cookie is read before every unsafe request and never cached: the token is stable for a session,
 * but setup, login, sign-up, invitation registration and logout responses replace it.
 */
async function csrfToken(force: boolean): Promise<string | null> {
  const existing = readCookie(CSRF_COOKIE_NAME);

  if (existing && !force) {
    return existing;
  }

  await refreshCsrfCookie();

  return readCookie(CSRF_COOKIE_NAME);
}

async function buildHeaders(
  method: HttpMethod,
  hasBody: boolean,
  options: Pick<ApiRequestOptions<unknown>, "workspaceScoped" | "workspaceId">,
  refreshCsrf: boolean,
) {
  const headers = new Headers({ Accept: "application/json" });

  if (hasBody) {
    headers.set("Content-Type", "application/json");
  }

  if (options.workspaceScoped ?? true) {
    const workspaceId = options.workspaceId ?? getWorkspaceId();

    if (workspaceId) {
      headers.set(WORKSPACE_HEADER_NAME, workspaceId);
    }
  }

  if (!SAFE_METHODS.has(method)) {
    const token = await csrfToken(refreshCsrf);

    if (token) {
      headers.set(CSRF_HEADER_NAME, token);
    }
  }

  return headers;
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" && error !== null && "name" in error && error.name === "AbortError"
  );
}

function redirectToLogin() {
  if (typeof window === "undefined" || window.location.pathname === "/login") {
    return;
  }

  window.location.assign(buildLoginHref(currentLocationReturnTo()));
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

async function send(
  path: string,
  method: HttpMethod,
  options: ApiRequestOptions<unknown>,
  refreshCsrf: boolean,
): Promise<Response> {
  const hasBody = options.body !== undefined;
  const headers = await buildHeaders(method, hasBody, options, refreshCsrf);

  try {
    return await fetch(buildApiUrl(path, options.query), {
      method,
      headers,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      credentials: "include",
      signal: options.signal,
    });
  } catch (cause) {
    if (isAbortError(cause)) {
      throw cause;
    }

    throw new ApiError({
      status: 0,
      code: NETWORK_ERROR_CODE,
      message: unreachableMessage(),
    });
  }
}

/**
 * A failed `fetch` means the browser got no usable response: the server is down, the URL points at
 * another service, or CORS rejected the dashboard's origin. Naming the URL makes all three diagnosable.
 */
function unreachableMessage(): string {
  const { apiUrl } = getClientRuntimeEnv();

  return (
    `Cannot reach the LibreOutbox API at ${apiUrl}. Check that the server is running on that ` +
    "address (LIBREOUTBOX_API_URL), that no other process uses its port, and that its allowed " +
    "origins (libreoutbox.security.allowed-origins) include this dashboard."
  );
}

function isCsrfRejection(status: number, payload: unknown): boolean {
  return status === 403 && toApiError(status, payload).code === "CSRF_TOKEN_INVALID";
}

/**
 * The single entry point for LibreOutbox API calls: cookies, CSRF, workspace header, typed errors and
 * the `401` redirect live here.
 *
 * CSRF recovery: the server keeps one token per session, so a rejection is rare (the cookie was
 * removed, or another tab started a new session). As a safety net, an unsafe request answered with
 * `403 CSRF_TOKEN_INVALID` is retried once after the cookie was re-read through
 * `GET /api/v1/auth/csrf` (concurrent refreshes share one request). This is safe for every method,
 * including non-idempotent POSTs, because Spring Security's CSRF filter rejects the request before it
 * reaches any controller: the first attempt had no effect, so the retry cannot duplicate it. Only that
 * exact error code triggers the retry; any other `403` (a missing permission) is returned unchanged,
 * and a second CSRF rejection is reported to the caller instead of looping.
 */
export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions<T> = {},
): Promise<T> {
  const method = options.method ?? "GET";
  let response = await send(path, method, options, false);
  let payload = await readJson(response);

  if (!SAFE_METHODS.has(method) && isCsrfRejection(response.status, payload)) {
    response = await send(path, method, options, true);
    payload = await readJson(response);
  }

  if (!response.ok) {
    const error = toApiError(response.status, payload);

    if (response.status === 401 && options.redirectOnUnauthorized !== false) {
      redirectToLogin();
    }

    throw error;
  }

  if (options.schema) {
    return options.schema.parse(payload);
  }

  return payload as T;
}

type BodyOptions<T> = Omit<ApiRequestOptions<T>, "method" | "body">;

export function apiGet<T>(path: string, options?: BodyOptions<T>) {
  return apiRequest<T>(path, { ...options, method: "GET" });
}

export function apiPost<T = void>(path: string, body?: unknown, options?: BodyOptions<T>) {
  return apiRequest<T>(path, { ...options, method: "POST", body });
}

export function apiPatch<T = void>(path: string, body?: unknown, options?: BodyOptions<T>) {
  return apiRequest<T>(path, { ...options, method: "PATCH", body });
}

export function apiPut<T = void>(path: string, body?: unknown, options?: BodyOptions<T>) {
  return apiRequest<T>(path, { ...options, method: "PUT", body });
}

export function apiDelete<T = void>(path: string, options?: BodyOptions<T>) {
  return apiRequest<T>(path, { ...options, method: "DELETE" });
}

/** Test helper. */
export function resetCsrfStateForTests() {
  csrfRequest = null;
}
