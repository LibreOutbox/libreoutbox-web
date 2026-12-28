/** Role → permission table from the API contract. The UI uses it to hide actions; the API enforces it. */
export const ROLES = ["OWNER", "ADMIN", "EDITOR", "VIEWER"] as const;
export type Role = (typeof ROLES)[number];

const READ_PERMISSIONS = [
  "workspace:read",
  "contacts:read",
  "templates:read",
  "sequences:read",
  "campaigns:read",
  "audiences:read",
  "messages:read",
  "events:read",
  "providers:read",
  "stats:read",
] as const;

const WRITE_PERMISSIONS = [
  "contacts:write",
  "templates:write",
  "sequences:write",
  "audiences:write",
  "campaigns:write",
  "messages:send",
  "events:write",
  "templates:publish",
  "sequences:publish",
  "campaigns:launch",
] as const;

const ADMIN_PERMISSIONS = [
  "providers:manage",
  "webhooks:read",
  "webhooks:manage",
  "api-keys:manage",
  "members:manage",
  "audit:read",
  "system:read",
] as const;

const OWNER_PERMISSIONS = ["workspace:manage", "workspace:delete"] as const;

export const PERMISSIONS = [
  ...READ_PERMISSIONS,
  ...WRITE_PERMISSIONS,
  ...ADMIN_PERMISSIONS,
  ...OWNER_PERMISSIONS,
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Permissions only people can hold; API keys cannot be granted these scopes. */
export const PERSON_ONLY_PERMISSIONS: readonly Permission[] = [
  "members:manage",
  "workspace:manage",
  "workspace:delete",
  "api-keys:manage",
  "system:read",
];

export const API_KEY_SCOPES: readonly Permission[] = PERMISSIONS.filter(
  (permission) => !PERSON_ONLY_PERMISSIONS.includes(permission),
);

const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  OWNER: new Set(PERMISSIONS),
  ADMIN: new Set([...READ_PERMISSIONS, ...WRITE_PERMISSIONS, ...ADMIN_PERMISSIONS]),
  EDITOR: new Set([...READ_PERMISSIONS, ...WRITE_PERMISSIONS]),
  VIEWER: new Set(READ_PERMISSIONS),
};

export function hasPermission(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) {
    return false;
  }

  return ROLE_PERMISSIONS[role].has(permission);
}

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  EDITOR: "Editor",
  VIEWER: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  OWNER: "Full access, including workspace settings and deletion.",
  ADMIN: "Everything an editor does, plus providers, webhooks, API keys and members.",
  EDITOR: "Create, edit, publish and send. No admin settings.",
  VIEWER: "Read-only access.",
};
