/** Plain-language explanations of OAuth scopes (LibreOutbox permissions), for consent and lists. */
const SCOPE_TEXT: Record<string, string> = {
  "workspace:read": "See the workspace name and settings",
  "contacts:read": "See contacts, their attributes, activity and suppressions",
  "contacts:write": "Create, update and delete contacts and suppressions",
  "templates:read": "See email templates and partials",
  "templates:write": "Create and edit template drafts",
  "templates:publish": "Publish templates so they are used for sending",
  "sequences:read": "See sequences, runs and statistics",
  "sequences:write": "Create and edit sequences, start and cancel runs",
  "sequences:publish": "Publish, pause and resume sequences",
  "audiences:read": "See audiences and who is in them",
  "audiences:write": "Create, edit and delete audiences",
  "campaigns:read": "See campaigns, reports and recipients",
  "campaigns:write": "Create and edit campaigns and send test emails",
  "campaigns:launch": "Launch, pause and cancel campaigns (sends email to real recipients)",
  "messages:read": "See sent emails and their delivery status (never the content)",
  "messages:send": "Send transactional emails",
  "events:read": "See tracked events",
  "events:write": "Track events (which can start sequences)",
  "providers:read": "See email providers (never their secrets)",
  "providers:manage": "Create and change email providers",
  "webhooks:read": "See webhook endpoints, including their URLs",
  "webhooks:manage": "Manage webhook endpoints for sequences",
  "stats:read": "See sending statistics",
  "audit:read": "See the audit log",
};

/** Short verbs for the action part of a scope (`contacts:write` → "Edit"), for compact lists. */
const ACTION_LABELS: Record<string, string> = {
  read: "View",
  write: "Edit",
  publish: "Publish",
  send: "Send",
  launch: "Launch",
  manage: "Manage",
};

export function describeScope(scope: string, fallback?: string): string {
  return SCOPE_TEXT[scope] ?? fallback ?? scope;
}

/** Labels where the generic verb would mislead (`events:write` records events, it edits nothing). */
const SCOPE_ACTION_LABELS: Record<string, string> = {
  "events:write": "Track",
};

export function scopeActionLabel(scope: string): string {
  const override = SCOPE_ACTION_LABELS[scope];

  if (override) {
    return override;
  }

  const action = scope.split(":")[1] ?? scope;

  return ACTION_LABELS[action] ?? action.charAt(0).toUpperCase() + action.slice(1);
}

/** Groups scopes by area (`contacts:read` → `contacts`) for compact display. */
export function groupScopes(scopes: readonly string[]): { area: string; scopes: string[] }[] {
  const groups = new Map<string, string[]>();

  for (const scope of scopes) {
    const area = scope.split(":")[0] ?? scope;
    groups.set(area, [...(groups.get(area) ?? []), scope]);
  }

  return [...groups.entries()].map(([area, items]) => ({ area, scopes: items }));
}
