import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiUrl, cursorPage } from "@/testing/api";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { AuditLogPage } from "./audit-log-page";

describe("AuditLogPage", () => {
  it("given events from every kind of actor, when the page loads, then actors and actions are readable", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/audit-events"), () =>
        HttpResponse.json(
          cursorPage([
            {
              id: "a1",
              actor: { type: "USER", id: "u-1", displayName: "Ada", email: "ada@example.com" },
              action: "provider.created",
              targetType: "provider",
              targetId: "p1234567890",
              createdAt: "2026-11-27T10:00:00Z",
            },
            {
              id: "a2",
              actor: { type: "API_KEY", id: "k1", displayName: "CI key", apiKeyPrefix: "lo_AbCd" },
              action: "template.published",
              createdAt: "2026-11-27T10:00:00Z",
            },
            {
              id: "a3",
              actor: {
                type: "OAUTH_CLIENT",
                id: "u-1",
                displayName: "Ada via Claude",
                email: "ada@example.com",
                clientName: "Claude",
              },
              action: "oauth.grant.workspace_added",
              targetType: "oauth_grant",
              createdAt: "2026-11-27T10:00:00Z",
            },
            {
              id: "a4",
              actor: { type: "SYSTEM", displayName: "System" },
              action: "campaign.some_new_thing",
              createdAt: "2026-11-27T10:00:00Z",
            },
          ]),
        ),
      ),
    );

    // WHEN
    renderWithProviders(<AuditLogPage />);

    // THEN
    expect(await screen.findByText("Created provider")).toBeInTheDocument();
    expect(screen.getAllByText("Provider")).not.toHaveLength(0);
    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(screen.getAllByText("ada@example.com")).toHaveLength(2);
    expect(screen.getByText("CI key")).toBeInTheDocument();
    expect(screen.getByText("lo_AbCd")).toBeInTheDocument();
    expect(screen.getByText("Ada via Claude")).toBeInTheDocument();
    expect(screen.getByText("Gave AI app access to workspace")).toBeInTheDocument();
    expect(screen.getByText("Campaign some new thing")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "API key" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "AI app" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "System" })).toBeInTheDocument();
  });

  it("given no events, when the page loads, then the empty state is shown", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/audit-events"), () => HttpResponse.json(cursorPage([]))));

    // WHEN
    renderWithProviders(<AuditLogPage />);

    // THEN
    expect(await screen.findByText("No audit events yet")).toBeInTheDocument();
  });
});
