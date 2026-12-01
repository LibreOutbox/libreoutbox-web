import { buildMe, OTHER_WORKSPACE_ID, WORKSPACE_ID } from "@/testing/fixtures";

import { resolveCurrentWorkspace } from "./current-workspace";

describe("resolveCurrentWorkspace", () => {
  const { workspaces } = buildMe();

  it.each([
    [OTHER_WORKSPACE_ID, OTHER_WORKSPACE_ID],
    [null, WORKSPACE_ID],
    ["removed-workspace", WORKSPACE_ID],
  ])("given stored id %j, when resolving, then picks %s", (storedId, expectedId) => {
    // WHEN
    const workspace = resolveCurrentWorkspace(workspaces, storedId);

    // THEN
    expect(workspace?.id).toBe(expectedId);
  });

  it("given no memberships, when resolving, then returns null", () => {
    // WHEN
    const workspace = resolveCurrentWorkspace([], WORKSPACE_ID);

    // THEN
    expect(workspace).toBeNull();
  });
});
