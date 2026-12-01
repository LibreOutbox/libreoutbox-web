import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { routerMock, setTestLocation } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import type { AuthorizationRequest } from "../api/oauth";
import { ConsentView } from "./consent-view";

const REQUEST: AuthorizationRequest = {
  client: {
    id: "c1",
    clientId: "https://claude.ai/oauth/metadata",
    name: "Claude",
    clientUri: "https://www.claude.ai/",
    logoUri: "https://claude.ai/logo.png",
  },
  redirectUri: "https://claude.ai/api/mcp/auth_callback",
  redirectHost: "claude.ai",
  loopbackRedirect: false,
  resource: "http://localhost:8080/mcp",
  scopeGroups: [
    {
      key: "contacts",
      label: "Contacts",
      scopes: [{ scope: "contacts:read", description: "Read contacts" }],
    },
    {
      key: "messages",
      label: "Messages",
      scopes: [{ scope: "messages:send", description: "Send email" }],
    },
  ],
  workspaces: [
    {
      id: "w1",
      name: "Acme",
      role: "OWNER",
      grantableScopes: ["contacts:read", "messages:send"],
      granted: false,
    },
    {
      id: "w2",
      name: "Side project",
      role: "VIEWER",
      grantableScopes: ["contacts:read"],
      granted: false,
    },
  ],
  expiresAt: "2026-11-29T12:00:00Z",
};

function mockDecision(redirectUri: string) {
  const decision: { body?: unknown } = {};
  server.use(
    http.post(
      apiUrl("/api/v1/oauth/authorization-requests/handle-1/decision"),
      async ({ request }) => {
        decision.body = await request.json();

        return HttpResponse.json({ redirectUri });
      },
    ),
  );

  return decision;
}

function mockRequest(request: AuthorizationRequest = REQUEST) {
  server.use(
    http.get(apiUrl("/api/v1/oauth/authorization-requests/handle-1"), () =>
      HttpResponse.json(request),
    ),
  );
}

describe("ConsentView", () => {
  beforeEach(() => {
    setCsrfCookie();
    setTestLocation("/oauth/consent?request=handle-1");
  });

  it("given a signed-out user, when the page opens, then they are sent to sign in and come back", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/auth/me"), () =>
        HttpResponse.json(apiErrorBody(401, "UNAUTHENTICATED", "Sign in"), { status: 401 }),
      ),
    );

    // WHEN
    renderWithProviders(<ConsentView navigate={vi.fn()} />, { workspaceId: null });

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith(
        "/login?returnTo=%2Foauth%2Fconsent%3Frequest%3Dhandle-1",
      );
    });
  });

  it("given a first consent, when approving with custom access, then the chosen workspaces and levels are posted and the browser follows the validated URL", async () => {
    // GIVEN
    mockRequest();
    const decision = mockDecision("https://claude.ai/api/mcp/auth_callback?code=abc&state=s");
    const navigate = vi.fn();
    const { user } = renderWithProviders(<ConsentView navigate={navigate} />, {
      workspaceId: "w2",
    });

    // WHEN
    await user.click(await screen.findByRole("checkbox", { name: /^Acme/ }));
    await user.click(screen.getByRole("radio", { name: "Custom" }));
    const contacts = screen.getByRole("radiogroup", { name: "Contacts" });
    await user.click(within(contacts).getByRole("radio", { name: "None" }));
    await user.click(screen.getByRole("button", { name: "Allow" }));

    // THEN
    await vi.waitFor(() => {
      expect(navigate).toHaveBeenCalledWith(
        "https://claude.ai/api/mcp/auth_callback?code=abc&state=s",
      );
    });
    expect(decision.body).toEqual({
      approve: true,
      workspaceIds: ["w1", "w2"],
      scopes: ["messages:send"],
    });
    expect(screen.getByText("claude.ai")).toBeInTheDocument();
    expect(screen.getByText("Claude wants to access your LibreOutbox account")).toBeInTheDocument();
  });

  it("given all permissions, when approving, then every scope the chosen workspaces allow is posted", async () => {
    // GIVEN
    mockRequest();
    const decision = mockDecision("https://claude.ai/api/mcp/auth_callback?code=abc");
    const { user } = renderWithProviders(<ConsentView navigate={vi.fn()} />, {
      workspaceId: "w1",
    });

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Allow" }));

    // THEN
    await vi.waitFor(() => {
      expect(decision.body).toEqual({
        approve: true,
        workspaceIds: ["w1"],
        scopes: ["contacts:read", "messages:send"],
      });
    });
    expect(screen.getByRole("radio", { name: "All permissions" })).toBeChecked();
    expect(screen.getByRole("list", { name: "Areas" })).toHaveTextContent("ContactsMessages");
  });

  it("given an existing connection, when the page loads, then its workspaces are pre-checked", async () => {
    // GIVEN
    mockRequest({
      ...REQUEST,
      workspaces: REQUEST.workspaces.map((workspace) => ({
        ...workspace,
        granted: workspace.id === "w2",
      })),
      existingConnection: {
        id: "g1",
        workspaceIds: ["w2"],
        scopes: ["contacts:read"],
        createdAt: "2026-11-01T00:00:00Z",
      },
    });

    // WHEN
    renderWithProviders(<ConsentView navigate={vi.fn()} />, { workspaceId: "w1" });

    // THEN
    expect(await screen.findByRole("checkbox", { name: /^Side project/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /^Acme/ })).not.toBeChecked();
    expect(
      screen.getByText("Claude wants to update its access to your LibreOutbox account"),
    ).toBeInTheDocument();
  });

  it("given only a viewer workspace chosen, when customising, then levels the role cannot grant are dimmed, not selectable and left out", async () => {
    // GIVEN
    mockRequest();
    const decision = mockDecision("https://claude.ai/api/mcp/auth_callback?code=abc");
    const { user } = renderWithProviders(<ConsentView navigate={vi.fn()} />, {
      workspaceId: "w2",
    });

    // WHEN
    await user.click(await screen.findByRole("radio", { name: "Custom" }));
    const messages = screen.getByRole("radiogroup", { name: "Messages" });
    const send = within(messages).getByRole("radio", { name: "Send" });
    await user.click(send);
    await user.click(screen.getByRole("button", { name: "Allow" }));

    // THEN
    expect(send).toHaveAttribute("aria-disabled", "true");
    expect(send).not.toBeChecked();
    expect(within(messages).getByRole("radio", { name: "None" })).toBeChecked();
    expect(screen.getByText(/need a higher role in the selected workspaces/)).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(decision.body).toEqual({
        approve: true,
        workspaceIds: ["w2"],
        scopes: ["contacts:read"],
      });
    });
  });

  it("given a level, when hovering it, then a tooltip explains what it allows", async () => {
    // GIVEN
    mockRequest();
    const { user } = renderWithProviders(<ConsentView navigate={vi.fn()} />, {
      workspaceId: "w2",
    });
    await user.click(await screen.findByRole("radio", { name: "Custom" }));

    // WHEN
    await user.hover(
      within(screen.getByRole("radiogroup", { name: "Messages" })).getByRole("radio", {
        name: "Send",
      }),
    );

    // THEN
    expect(
      await screen.findByRole("tooltip", { name: /Your role in the selected workspaces/ }),
    ).toBeInTheDocument();
  });

  it("given many workspaces, when selecting all and then none, then the count follows", async () => {
    // GIVEN
    mockRequest({
      ...REQUEST,
      workspaces: ["w1", "w2", "w3", "w4"].map((id) => ({
        id,
        name: `Workspace ${id}`,
        role: "EDITOR" as const,
        grantableScopes: ["contacts:read"],
        granted: false,
      })),
    });
    const { user } = renderWithProviders(<ConsentView navigate={vi.fn()} />, {
      workspaceId: "w1",
    });
    const selectAll = await screen.findByRole("checkbox", { name: "Select all" });

    // WHEN
    await user.click(selectAll);

    // THEN
    expect(screen.getByText("4 of 4 selected")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /^Workspace w4/ })).toBeChecked();

    // WHEN
    await user.click(selectAll);

    // THEN
    expect(screen.getByText("0 of 4 selected")).toBeInTheDocument();
    expect(selectAll).not.toBeChecked();
    expect(screen.getByText(/Select a workspace to see/)).toBeInTheDocument();
  });

  it("given a few workspaces, when the page loads, then there is no select all", async () => {
    // WHEN
    mockRequest();
    renderWithProviders(<ConsentView navigate={vi.fn()} />, { workspaceId: "w1" });

    // THEN
    expect(await screen.findByRole("checkbox", { name: /^Acme/ })).toBeChecked();
    expect(screen.queryByRole("checkbox", { name: "Select all" })).not.toBeInTheDocument();
  });

  it("given a single workspace, when approving, then it is used without a choice", async () => {
    // GIVEN
    mockRequest({ ...REQUEST, workspaces: REQUEST.workspaces.slice(1) });
    const decision = mockDecision("https://claude.ai/api/mcp/auth_callback?code=abc");
    const { user } = renderWithProviders(<ConsentView navigate={vi.fn()} />, {
      workspaceId: null,
    });

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Allow" }));

    // THEN
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getByText("Side project")).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(decision.body).toEqual({
        approve: true,
        workspaceIds: ["w2"],
        scopes: ["contacts:read"],
      });
    });
  });

  it("given a workspace whose role allows nothing, when approving with all permissions, then the form explains it", async () => {
    // GIVEN
    mockRequest({
      ...REQUEST,
      workspaces: [
        { id: "w9", name: "Read-only", role: "VIEWER", grantableScopes: [], granted: false },
      ],
    });
    const decision = mockDecision("https://claude.ai/api/mcp/auth_callback?code=abc");
    const { user } = renderWithProviders(<ConsentView navigate={vi.fn()} />, {
      workspaceId: null,
    });

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Allow" }));

    // THEN
    expect(
      await screen.findAllByText(
        "Your role in the selected workspaces allows none of the requested permissions.",
      ),
    ).toHaveLength(2);
    expect(decision.body).toBeUndefined();
  });

  it("given no workspace checked, when approving, then the form asks for one and posts nothing", async () => {
    // GIVEN
    mockRequest();
    const decision = mockDecision("https://claude.ai/api/mcp/auth_callback?code=abc");
    const { user } = renderWithProviders(<ConsentView navigate={vi.fn()} />, {
      workspaceId: "w1",
    });

    // WHEN
    await user.click(await screen.findByRole("checkbox", { name: /^Acme/ }));
    await user.click(screen.getByRole("button", { name: "Allow" }));

    // THEN
    expect(await screen.findByText("Choose at least one workspace.")).toBeInTheDocument();
    expect(decision.body).toBeUndefined();
  });

  it("given every allowed scope unchecked, when approving, then the form asks for a permission", async () => {
    // GIVEN
    mockRequest();
    const { user } = renderWithProviders(<ConsentView navigate={vi.fn()} />, {
      workspaceId: "w2",
    });

    // WHEN
    await user.click(await screen.findByRole("radio", { name: "Custom" }));
    await user.click(
      within(screen.getByRole("radiogroup", { name: "Contacts" })).getByRole("radio", {
        name: "None",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Allow" }));

    // THEN
    expect(
      await screen.findByText("Choose at least one permission your role allows."),
    ).toBeInTheDocument();
  });

  it.each([
    ["workspaceIds", "REQUIRED", /Choose at least one workspace/],
    ["workspaceIds[0]", "NOT_A_MEMBER", /no longer a member of one of these workspaces/],
    ["scopes", "REQUIRED", /Choose at least one permission/],
    ["scopes", "NOT_GRANTABLE", /does not allow these permissions/],
    ["scopes", "UNKNOWN", /does not know/],
  ])(
    "given the server rejects %s with %s, when approving, then the field shows a friendly error",
    async (field, code, text) => {
      // GIVEN
      mockRequest();
      server.use(
        http.post(apiUrl("/api/v1/oauth/authorization-requests/handle-1/decision"), () =>
          HttpResponse.json(
            apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [{ field, code, message: "x" }]),
            { status: 400 },
          ),
        ),
      );
      const navigate = vi.fn();
      const { user } = renderWithProviders(<ConsentView navigate={navigate} />, {
        workspaceId: "w1",
      });

      // WHEN
      await user.click(await screen.findByRole("button", { name: "Allow" }));

      // THEN
      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(navigate).not.toHaveBeenCalled();
    },
  );

  it("given a tampered decision response, when approving, then the browser is not redirected", async () => {
    // GIVEN
    mockRequest();
    mockDecision("https://evil.example/steal?code=abc");
    const navigate = vi.fn();
    const { user } = renderWithProviders(<ConsentView navigate={navigate} />, {
      workspaceId: null,
    });

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Allow" }));

    // THEN
    expect(await screen.findByText(/unexpected address/)).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("given a loopback client, when cancelling, then the user is sent back without warnings", async () => {
    // GIVEN
    mockRequest({
      ...REQUEST,
      redirectUri: "http://127.0.0.1:4567/callback",
      redirectHost: "127.0.0.1:4567",
      loopbackRedirect: true,
    });
    const decision = mockDecision("http://127.0.0.1:4567/callback?error=access_denied");
    const navigate = vi.fn();
    const { user } = renderWithProviders(<ConsentView navigate={navigate} />, {
      workspaceId: null,
    });

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Cancel" }));

    // THEN
    await vi.waitFor(() => {
      expect(navigate).toHaveBeenCalledWith("http://127.0.0.1:4567/callback?error=access_denied");
    });
    expect(decision.body).toEqual({ approve: false });
    expect(screen.queryByText(/127\.0\.0\.1/)).not.toBeInTheDocument();
  });

  it("given a user without workspaces, when the page loads, then only cancelling is offered", async () => {
    // GIVEN
    mockRequest({ ...REQUEST, workspaces: [] });

    // WHEN
    renderWithProviders(<ConsentView navigate={vi.fn()} />, { workspaceId: null });

    // THEN
    expect(await screen.findByText(/not a member of any workspace/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Allow" })).not.toBeInTheDocument();
  });

  it.each([
    ["NOT_FOUND", 404, /does not exist/],
    ["CONFLICT", 409, /already answered or has expired/],
    ["PRECONDITION_FAILED", 412, /could not be verified/],
  ])(
    "given the request fails with %s, when loading, then it is explained",
    async (code, status, text) => {
      // GIVEN
      server.use(
        http.get(apiUrl("/api/v1/oauth/authorization-requests/handle-1"), () =>
          HttpResponse.json(apiErrorBody(status, code, "x"), { status }),
        ),
      );

      // WHEN
      renderWithProviders(<ConsentView navigate={vi.fn()} />, { workspaceId: null });

      // THEN
      expect(await screen.findByText(text)).toBeInTheDocument();
    },
  );

  it("given an error from the authorization endpoint, when the page opens, then it is explained without loading anything", async () => {
    // GIVEN
    setTestLocation("/oauth/consent?error=invalid_redirect_uri");

    // WHEN
    renderWithProviders(<ConsentView navigate={vi.fn()} />, { workspaceId: null });

    // THEN
    expect(await screen.findByText("Unexpected return address")).toBeInTheDocument();
  });
});
