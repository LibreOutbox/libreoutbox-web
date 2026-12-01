import {
  currentPermissionLevel,
  NO_ACCESS,
  permissionLevels,
  withPermissionLevel,
} from "./permission-levels";

const TEMPLATES = {
  key: "templates",
  label: "Templates",
  scopes: [
    { scope: "templates:read", description: "View templates" },
    { scope: "templates:write", description: "Edit templates" },
    { scope: "templates:publish", description: "Publish templates" },
  ],
};
const CONTACTS = {
  key: "contacts",
  label: "Contacts",
  scopes: [{ scope: "contacts:read", description: "View contacts" }],
};
const ORDER = ["contacts:read", "templates:read", "templates:write", "templates:publish"];
const EDITOR = new Set(ORDER);
const VIEWER = new Set(["contacts:read", "templates:read"]);

describe("permissionLevels", () => {
  it("given an area, when listing levels, then None comes first and each level includes the ones before", () => {
    // WHEN
    const levels = permissionLevels(TEMPLATES, VIEWER);

    // THEN
    expect(
      levels.map(({ value, label, scopes, allowed }) => ({ value, label, scopes, allowed })),
    ).toEqual([
      { value: NO_ACCESS, label: "None", scopes: [], allowed: true },
      { value: "templates:read", label: "View", scopes: ["templates:read"], allowed: true },
      {
        value: "templates:write",
        label: "Edit",
        scopes: ["templates:read", "templates:write"],
        allowed: false,
      },
      {
        value: "templates:publish",
        label: "Publish",
        scopes: ["templates:read", "templates:write", "templates:publish"],
        allowed: false,
      },
    ]);
    expect(levels[0]?.description).toBe("No access to templates");
    expect(levels[1]?.description).toBe("See email templates and partials");
  });
});

describe("currentPermissionLevel", () => {
  it.each([
    [ORDER, EDITOR, "templates:publish"],
    [ORDER, VIEWER, "templates:read"],
    [["templates:read", "templates:write"], EDITOR, "templates:write"],
    [["contacts:read"], EDITOR, NO_ACCESS],
    [["templates:write"], VIEWER, NO_ACCESS],
  ])(
    "given scopes %j, when reading the level, then it is the highest chosen and grantable",
    (scopes, grantable, expected) => {
      // WHEN
      const level = currentPermissionLevel(TEMPLATES, scopes, grantable);

      // THEN
      expect(level).toBe(expected);
    },
  );
});

describe("withPermissionLevel", () => {
  it.each([
    [ORDER, "templates:read", ["contacts:read", "templates:read"]],
    [["contacts:read"], "templates:write", ["contacts:read", "templates:read", "templates:write"]],
    [ORDER, NO_ACCESS, ["contacts:read"]],
    [["templates:publish"], "unknown", []],
  ])(
    "given scopes %j, when setting the level to %s, then only that area changes",
    (scopes, level, expected) => {
      // WHEN
      const next = withPermissionLevel(ORDER, scopes, TEMPLATES, level);

      // THEN
      expect(next).toEqual(expected);
    },
  );

  it("given another area, when setting a level there, then templates stay as chosen", () => {
    // WHEN
    const next = withPermissionLevel(ORDER, ["templates:read"], CONTACTS, NO_ACCESS);

    // THEN
    expect(next).toEqual(["templates:read"]);
  });
});
