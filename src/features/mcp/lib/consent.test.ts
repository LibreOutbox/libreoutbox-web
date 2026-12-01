import type { AuthorizationRequest } from "../api/oauth";
import { defaultConsentValues, effectiveScopes, grantableAreas, homePageHost } from "./consent";
import { describeRemoval } from "./grants";

const REQUEST: Pick<AuthorizationRequest, "scopeGroups" | "workspaces"> = {
  scopeGroups: [
    {
      key: "contacts",
      label: "Contacts",
      scopes: [
        { scope: "contacts:read", description: "Read" },
        { scope: "contacts:write", description: "Write" },
      ],
    },
  ],
  workspaces: [
    { id: "w1", name: "Viewer space", role: "VIEWER", grantableScopes: [], granted: false },
    {
      id: "w2",
      name: "Editor space",
      role: "EDITOR",
      grantableScopes: ["contacts:read", "contacts:write"],
      granted: false,
    },
    {
      id: "w3",
      name: "Other",
      role: "VIEWER",
      grantableScopes: ["contacts:read"],
      granted: false,
    },
  ],
};

describe("defaultConsentValues", () => {
  it.each([
    ["the current usable workspace", "w3", ["w3"]],
    ["the first usable workspace when the current one allows nothing", "w1", ["w2"]],
    ["the first usable workspace without a current one", null, ["w2"]],
  ])("given %s, when choosing defaults, then it is preselected", (_case, current, expected) => {
    // WHEN
    const values = defaultConsentValues(REQUEST, current);

    // THEN
    expect(values).toEqual({
      workspaceIds: expected,
      access: "all",
      scopes: ["contacts:read", "contacts:write"],
    });
  });

  it("given workspaces the existing connection uses, when choosing defaults, then exactly those are preselected", () => {
    // GIVEN
    const request = {
      ...REQUEST,
      workspaces: REQUEST.workspaces.map((workspace) => ({
        ...workspace,
        granted: workspace.id !== "w2",
      })),
    };

    // WHEN
    const values = defaultConsentValues(request, "w2");

    // THEN
    expect(values.workspaceIds).toEqual(["w1", "w3"]);
  });

  it("given a single workspace whose role allows nothing, when choosing defaults, then it is still preselected", () => {
    // GIVEN
    const request = { ...REQUEST, workspaces: REQUEST.workspaces.slice(0, 1) };

    // WHEN
    const values = defaultConsentValues(request, null);

    // THEN
    expect(values.workspaceIds).toEqual(["w1"]);
  });

  it("given no usable workspace, when choosing defaults, then none is preselected", () => {
    // WHEN
    const values = defaultConsentValues({ ...REQUEST, workspaces: [] }, null);

    // THEN
    expect(values.workspaceIds).toEqual([]);
  });
});

describe("effectiveScopes", () => {
  it.each([
    [["w3"], ["contacts:read", "contacts:write"], ["contacts:read"]],
    [["w2", "w3"], ["contacts:write"], ["contacts:write"]],
    [["w1"], ["contacts:read"], []],
    [[], ["contacts:read"], []],
  ])(
    "given workspaces %j and custom scopes %j, when computing, then %j is sent",
    (workspaceIds, scopes, expected) => {
      // WHEN
      const result = effectiveScopes(REQUEST, { workspaceIds, access: "custom", scopes });

      // THEN
      expect(result).toEqual(expected);
    },
  );

  it.each([
    [["w2"], ["contacts:read", "contacts:write"]],
    [["w3"], ["contacts:read"]],
    [["w1"], []],
  ])(
    "given all access in workspaces %j, when computing, then every grantable scope %j is sent",
    (workspaceIds, expected) => {
      // WHEN
      const result = effectiveScopes(REQUEST, { workspaceIds, access: "all", scopes: [] });

      // THEN
      expect(result).toEqual(expected);
    },
  );
});

describe("grantableAreas", () => {
  it("given grantable scopes, when summarising, then only areas with one of them remain", () => {
    // GIVEN
    const groups = [
      ...REQUEST.scopeGroups,
      {
        key: "webhooks",
        label: "Webhooks",
        scopes: [{ scope: "webhooks:manage", description: "x" }],
      },
    ];

    // WHEN
    const areas = grantableAreas(groups, new Set(["contacts:read"]));

    // THEN
    expect(areas.map((group) => group.key)).toEqual(["contacts"]);
  });
});

describe("homePageHost", () => {
  it.each([
    ["https://www.claude.ai/", "claude.ai"],
    ["https://chatgpt.com:8443/apps", "chatgpt.com:8443"],
    ["javascript:alert(1)", null],
    ["not a url", null],
    [null, null],
    [undefined, null],
  ])("given %s, when reading the host, then returns %s", (uri, expected) => {
    // WHEN
    const host = homePageHost(uri);

    // THEN
    expect(host).toBe(expected);
  });
});

describe("describeRemoval", () => {
  it.each([
    [{ connections: 0, revoked: 0 }, "No connection had access to this workspace"],
    [{ connections: 1, revoked: 0 }, "Removed this workspace from 1 connection"],
    [
      { connections: 1, revoked: 1 },
      "Removed this workspace from 1 connection (1 had no other workspace and was disconnected)",
    ],
    [
      { connections: 3, revoked: 2 },
      "Removed this workspace from 3 connections (2 had no other workspace and were disconnected)",
    ],
  ])("given %j, when describing, then says %s", (result, text) => {
    // WHEN
    const message = describeRemoval(result);

    // THEN
    expect(message).toBe(text);
  });
});
