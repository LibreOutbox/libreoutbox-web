import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, page, setCsrfCookie } from "@/testing/api";
import { buildMe, OTHER_WORKSPACE_ID, WORKSPACE_ID } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import type { OAuthGrant } from "../api/oauth";
import { McpConnectionsPage } from "./mcp-connections-page";

const GRANT: OAuthGrant = {
  id: "g1",
  client: {
    id: "c1",
    clientId: "client-1",
    name: "Claude",
    clientUri: "https://claude.ai",
    logoUri: "https://claude.ai/logo.png",
  },
  user: { id: "u-1", email: "ada@example.com", displayName: "Ada" },
  workspaces: [{ id: WORKSPACE_ID, name: "Acme", grantedAt: "2026-11-28T10:00:00Z" }],
  scopes: ["contacts:read"],
  createdAt: "2026-11-28T10:00:00Z",
  lastUsedAt: "2026-11-28T11:00:00Z",
  expiresAt: "2026-12-28T10:00:00Z",
};

const REMOVED = { connections: 1, revoked: 0 };

function mockAll() {
  const calls: { method: string; path: string; body?: unknown }[] = [];
  server.use(
    http.get(apiUrl("/api/v1/auth/me/oauth-grants"), () => HttpResponse.json(page([GRANT]))),
    http.get(apiUrl("/api/v1/oauth/clients"), () =>
      HttpResponse.json([
        { client: GRANT.client, activeGrants: 1, lastUsedAt: "2026-11-28T11:00:00Z" },
      ]),
    ),
    http.get(apiUrl("/api/v1/oauth/grants"), ({ request }) => {
      calls.push({ method: "GET", path: new URL(request.url).search });

      return HttpResponse.json(page([GRANT]));
    }),
    http.delete(apiUrl("/api/v1/auth/me/oauth-grants/g1"), () => {
      calls.push({ method: "DELETE", path: "me:g1" });

      return new HttpResponse(null, { status: 204 });
    }),
    http.put(apiUrl("/api/v1/auth/me/oauth-grants/g1/workspaces"), async ({ request }) => {
      const body = (await request.json()) as { workspaceIds: string[] };
      calls.push({ method: "PUT", path: "me:g1", body });

      return HttpResponse.json({
        ...GRANT,
        workspaces: body.workspaceIds.map((id) => ({
          id,
          name: id === WORKSPACE_ID ? "Acme" : "Side project",
          grantedAt: "2026-11-28T10:00:00Z",
        })),
      });
    }),
    http.delete(apiUrl("/api/v1/oauth/clients/c1"), () => {
      calls.push({ method: "DELETE", path: "client:c1" });

      return HttpResponse.json(REMOVED);
    }),
    http.delete(apiUrl("/api/v1/oauth/grants/g1"), () => {
      calls.push({ method: "DELETE", path: "grant:g1" });

      return HttpResponse.json(REMOVED);
    }),
    http.delete(apiUrl("/api/v1/oauth/grants"), () => {
      calls.push({ method: "DELETE", path: "grants" });

      return HttpResponse.json({ connections: 2, revoked: 1 });
    }),
  );

  return calls;
}

function deletes(calls: { method: string; path: string }[]) {
  return calls.filter((call) => call.method === "DELETE").map((call) => call.path);
}

describe("McpConnectionsPage", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given an owner, when the page loads, then own connections with workspace chips, workspace apps and the MCP URL are shown", async () => {
    // GIVEN
    mockAll();

    // WHEN
    renderWithProviders(<McpConnectionsPage />);

    // THEN
    const mine = await screen.findByRole("list", { name: "Your MCP connections" });
    expect(within(mine).getByText("Claude")).toBeInTheDocument();
    expect(within(mine).getByRole("list", { name: "Workspaces" })).toHaveTextContent("Acme");
    expect(within(mine).getByText(/^Last used/)).toBeInTheDocument();
    expect(await screen.findByText("Connected apps in Acme")).toBeInTheDocument();
    expect(screen.getByText("http://api.libreoutbox.test/mcp")).toBeInTheDocument();
  });

  it("given no connections of my own, when the page loads, then the setup steps come first", async () => {
    // GIVEN
    mockAll();
    server.use(http.get(apiUrl("/api/v1/auth/me/oauth-grants"), () => HttpResponse.json(page([]))));

    // WHEN
    renderWithProviders(<McpConnectionsPage />);

    // THEN
    const setup = await screen.findByText("Connect an AI assistant");
    await screen.findByText("No connected apps");
    const mine = screen.getByText("Your connections");
    expect(setup.compareDocumentPosition(mine) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("given my connection, when disconnecting it, then it is revoked everywhere", async () => {
    // GIVEN
    const calls = mockAll();
    const { user } = renderWithProviders(<McpConnectionsPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Disconnect Claude" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Disconnect" }),
    );

    // THEN
    await vi.waitFor(() => {
      expect(deletes(calls)).toEqual(["me:g1"]);
    });
    expect(await screen.findByText("Claude was disconnected")).toBeInTheDocument();
  });

  it("given my connection, when adding a workspace, then the new workspace list is saved", async () => {
    // GIVEN
    const calls = mockAll();
    const { user } = renderWithProviders(<McpConnectionsPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Workspaces of Claude" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("checkbox", { name: /^Side project/ }));
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    // THEN
    await vi.waitFor(() => {
      expect(calls.find((call) => call.method === "PUT")?.body).toEqual({
        workspaceIds: [WORKSPACE_ID, OTHER_WORKSPACE_ID],
      });
    });
    expect(await screen.findByText("Claude can now use 2 workspaces")).toBeInTheDocument();
  });

  it("given my connection, when unchecking every workspace, then saving is refused with a hint to disconnect", async () => {
    // GIVEN
    const calls = mockAll();
    const { user } = renderWithProviders(<McpConnectionsPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Workspaces of Claude" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("checkbox", { name: /^Acme/ }));
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    // THEN
    expect(await within(dialog).findByText(/disconnect the app/)).toBeInTheDocument();
    expect(calls.some((call) => call.method === "PUT")).toBe(false);
  });

  it("given the server rejects a workspace, when saving, then the field error is shown", async () => {
    // GIVEN
    mockAll();
    server.use(
      http.put(apiUrl("/api/v1/auth/me/oauth-grants/g1/workspaces"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            { field: "workspaceIds", code: "NOT_A_MEMBER", message: "x" },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = renderWithProviders(<McpConnectionsPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Workspaces of Claude" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    // THEN
    expect(await within(dialog).findByText(/no longer a member/)).toBeInTheDocument();
  });

  it("given a connected app, when removing it from the workspace, then only this workspace is removed", async () => {
    // GIVEN
    const calls = mockAll();
    const { user } = renderWithProviders(<McpConnectionsPage />);

    // WHEN
    await user.click(
      await screen.findByRole("button", { name: "Remove Claude from this workspace" }),
    );
    const dialog = await screen.findByRole("alertdialog");

    // THEN
    expect(dialog).toHaveTextContent("Their other workspaces are not affected.");

    // WHEN
    await user.click(within(dialog).getByRole("button", { name: "Remove from workspace" }));

    // THEN
    await vi.waitFor(() => {
      expect(deletes(calls)).toEqual(["client:c1"]);
    });
    expect(await screen.findByText("Removed this workspace from 1 connection")).toBeInTheDocument();
  });

  it("given a member's connection, when removing its access, then the workspace is removed from that connection", async () => {
    // GIVEN
    const calls = mockAll();
    const { user } = renderWithProviders(<McpConnectionsPage />);

    // WHEN
    await user.click(
      await screen.findByRole("button", { name: "Remove access of Claude for Ada" }),
    );
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Remove from workspace",
      }),
    );

    // THEN
    await vi.waitFor(() => {
      expect(deletes(calls)).toEqual(["grant:g1"]);
    });
  });

  it("given connections, when removing all, then the toast reports the revoked ones", async () => {
    // GIVEN
    const calls = mockAll();
    const { user } = renderWithProviders(<McpConnectionsPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Remove all" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Remove all" }),
    );

    // THEN
    await vi.waitFor(() => {
      expect(deletes(calls)).toEqual(["grants"]);
    });
    expect(
      await screen.findByText(
        "Removed this workspace from 2 connections (1 had no other workspace and was disconnected)",
      ),
    ).toBeInTheDocument();
  });

  it("given an app filter, when choosing an app, then connections are listed for that app", async () => {
    // GIVEN
    const calls = mockAll();
    const { user } = renderWithProviders(<McpConnectionsPage />);
    await screen.findByRole("option", { name: "Claude" });

    // WHEN
    await user.selectOptions(screen.getByRole("combobox", { name: "Filter by app" }), "c1");

    // THEN
    await vi.waitFor(() => {
      expect(calls.some((call) => call.method === "GET" && call.path.includes("clientId=c1"))).toBe(
        true,
      );
    });
  });

  it("given an editor, when the page loads, then only their own connections are shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("EDITOR"))),
      http.get(apiUrl("/api/v1/auth/me/oauth-grants"), () => HttpResponse.json(page([]))),
    );

    // WHEN
    renderWithProviders(<McpConnectionsPage />);

    // THEN
    expect(await screen.findByText("No connected apps")).toBeInTheDocument();
    expect(screen.queryByText(/Connected apps in/)).not.toBeInTheDocument();
  });
});
