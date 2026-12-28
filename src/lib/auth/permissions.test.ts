import {
  API_KEY_SCOPES,
  hasPermission,
  PERMISSIONS,
  type Permission,
  type Role,
} from "./permissions";

describe("hasPermission", () => {
  it.each<[Role, Permission, boolean]>([
    ["VIEWER", "contacts:read", true],
    ["VIEWER", "contacts:write", false],
    ["VIEWER", "campaigns:launch", false],
    ["EDITOR", "templates:publish", true],
    ["EDITOR", "messages:send", true],
    ["EDITOR", "providers:manage", false],
    ["EDITOR", "audit:read", false],
    ["EDITOR", "system:read", false],
    ["ADMIN", "system:read", true],
    ["ADMIN", "members:manage", true],
    ["ADMIN", "api-keys:manage", true],
    ["ADMIN", "workspace:manage", false],
    ["ADMIN", "workspace:delete", false],
    ["OWNER", "workspace:delete", true],
  ])("given role %s, when checking %s, then returns %s", (role, permission, expected) => {
    // WHEN
    const result = hasPermission(role, permission);

    // THEN
    expect(result).toBe(expected);
  });

  it.each([[null], [undefined]])(
    "given no role (%j), when checking, then nothing is allowed",
    (role) => {
      // WHEN
      const result = hasPermission(role, "contacts:read");

      // THEN
      expect(result).toBe(false);
    },
  );
});

describe("API_KEY_SCOPES", () => {
  it("given the permission catalog, when listing key scopes, then person-only permissions are excluded", () => {
    // WHEN
    const excluded = PERMISSIONS.filter((permission) => !API_KEY_SCOPES.includes(permission));

    // THEN
    expect(excluded).toEqual([
      "api-keys:manage",
      "members:manage",
      "system:read",
      "workspace:manage",
      "workspace:delete",
    ]);
  });
});
