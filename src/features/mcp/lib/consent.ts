import { ApiError } from "@/lib/api/errors";

import type { AuthorizationRequest } from "../api/oauth";

type ConsentWorkspace = AuthorizationRequest["workspaces"][number];

/** "all" grants every requested scope the chosen workspaces allow; "custom" uses `scopes`. */
export type ConsentAccess = "all" | "custom";

export type ConsentValues = { workspaceIds: string[]; access: ConsentAccess; scopes: string[] };

/** Every scope the app asked for, in the server's display order. */
export function requestedScopes(request: Pick<AuthorizationRequest, "scopeGroups">): string[] {
  return request.scopeGroups.flatMap((group) => group.scopes.map(({ scope }) => scope));
}

/** Scopes the user's role allows in at least one of the chosen workspaces. */
export function grantableScopes(
  workspaces: readonly ConsentWorkspace[],
  workspaceIds: readonly string[],
): Set<string> {
  const chosen = new Set(workspaceIds);

  return new Set(
    workspaces
      .filter((workspace) => chosen.has(workspace.id))
      .flatMap((workspace) => workspace.grantableScopes),
  );
}

/**
 * The scopes that are sent on approval: grantable in a chosen workspace and, with custom access,
 * chosen by the user.
 */
export function effectiveScopes(
  request: Pick<AuthorizationRequest, "scopeGroups" | "workspaces">,
  values: ConsentValues,
): string[] {
  const grantable = grantableScopes(request.workspaces, values.workspaceIds);
  const requested = requestedScopes(request);
  const checked = new Set(values.access === "all" ? requested : values.scopes);

  return requested.filter((scope) => checked.has(scope) && grantable.has(scope));
}

/**
 * Initial choices: the workspaces the existing connection already uses, otherwise the workspace the
 * user is working in (or the first one where their role allows anything; the only one when there is
 * just one). Access starts at everything the role allows; on reconsent too, because the app asks for
 * the scopes again. Custom access starts from every requested scope.
 */
export function defaultConsentValues(
  request: Pick<AuthorizationRequest, "scopeGroups" | "workspaces">,
  currentWorkspaceId: string | null,
): ConsentValues {
  const granted = request.workspaces.filter((workspace) => workspace.granted);
  const usable = request.workspaces.filter((workspace) => workspace.grantableScopes.length > 0);
  const current = usable.find((workspace) => workspace.id === currentWorkspaceId);
  const fallback = request.workspaces.length === 1 ? request.workspaces[0] : usable[0];
  const initial = granted.length > 0 ? granted : [current ?? fallback].filter(isPresent);

  return {
    workspaceIds: initial.map((workspace) => workspace.id),
    access: "all",
    scopes: requestedScopes(request),
  };
}

function isPresent<T>(value: T | undefined): value is T {
  return value !== undefined;
}

/** Areas (scope groups) with at least one grantable scope, for the "all permissions" summary. */
export function grantableAreas(
  groups: AuthorizationRequest["scopeGroups"],
  grantable: ReadonlySet<string>,
): AuthorizationRequest["scopeGroups"] {
  return groups.filter((group) => group.scopes.some(({ scope }) => grantable.has(scope)));
}

/** Friendlier texts for the decision endpoint's field error codes. */
const FIELD_ERROR_TEXT: Record<string, string> = {
  "workspaceIds:REQUIRED": "Choose at least one workspace.",
  "workspaceIds:NOT_A_MEMBER":
    "You are no longer a member of one of these workspaces. Reload the page and choose again.",
  "scopes:REQUIRED": "Choose at least one permission.",
  "scopes:UNKNOWN": "The app asked for a permission LibreOutbox does not know.",
  "scopes:NOT_GRANTABLE": "Your role in the chosen workspaces does not allow these permissions.",
};

/** Replaces the decision endpoint's field error messages with friendlier texts by code. */
export function withConsentFieldMessages(error: unknown): unknown {
  if (!(error instanceof ApiError) || error.fieldErrors.length === 0) {
    return error;
  }

  return new ApiError({
    status: error.status,
    code: error.code,
    message: error.message,
    details: error.details,
    traceId: error.traceId,
    fieldErrors: error.fieldErrors.map((fieldError) => {
      const top = fieldError.field.split(/[.[]/)[0] ?? fieldError.field;

      return {
        ...fieldError,
        message: FIELD_ERROR_TEXT[`${top}:${fieldError.code}`] ?? fieldError.message,
      };
    }),
  });
}

/** The host of an app's home page for display ("claude.ai"); null when it is not an http(s) URL. */
export function homePageHost(clientUri: string | null | undefined): string | null {
  if (!clientUri) {
    return null;
  }

  try {
    const url = new URL(clientUri);

    return url.protocol === "https:" || url.protocol === "http:"
      ? url.host.replace(/^www\./, "")
      : null;
  } catch {
    return null;
  }
}
