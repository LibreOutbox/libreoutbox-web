import { describeAction, describeTargetType } from "./audit-actions";

describe("describeAction", () => {
  it.each([
    ["provider.created", "Created provider"],
    ["oauth.client.authorized", "Connected AI app"],
    ["oauth.grant.workspace_added", "Gave AI app access to workspace"],
    ["oauth.grant.workspace_removed", "Removed AI app access to workspace"],
    ["oauth.grant.revoked", "Disconnected AI app"],
    ["api_key.rotated", "Rotated api key"],
    ["member.role_changed", "Changed member role"],
    ["api_key.created", "Created API key"],
    ["team.role_changed", "Team role changed"],
    ["workspace.export", "Workspace export"],
    ["single", "Single"],
    ["", ""],
  ])("given %j, when describing, then returns %j", (action, expected) => {
    // WHEN
    const label = describeAction(action);

    // THEN
    expect(label).toBe(expected);
  });
});

describe("describeTargetType", () => {
  it.each([
    ["webhook_endpoint", "Webhook endpoint"],
    ["oauth.grant", "Oauth grant"],
    ["provider", "Provider"],
    ["api_key", "API key"],
  ])("given %j, when describing, then returns %j", (type, expected) => {
    // WHEN
    const label = describeTargetType(type);

    // THEN
    expect(label).toBe(expected);
  });
});
