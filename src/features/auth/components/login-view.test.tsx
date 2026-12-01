import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { getWorkspaceId } from "@/lib/api/workspace-store";
import { apiUrl, setCsrfCookie } from "@/testing/api";
import { buildMe, OTHER_WORKSPACE_ID, WORKSPACE_ID } from "@/testing/fixtures";
import { routerMock, setTestLocation } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { LoginView } from "./login-view";

function mockStatus(status: { setupRequired?: boolean; signupEnabled?: boolean }) {
  server.use(
    http.get(apiUrl("/api/v1/setup/status"), () =>
      HttpResponse.json({
        setupRequired: false,

        signupEnabled: false,
        ...status,
      }),
    ),
  );
}

describe("LoginView", () => {
  it("given first-run setup is required, when the page loads, then it redirects to setup", async () => {
    // GIVEN
    mockStatus({ setupRequired: true });

    // WHEN
    renderWithProviders(<LoginView />, { workspaceId: null });

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith("/setup");
    });
  });

  it("given sign-up is enabled, when the page loads, then a sign-up link is offered", async () => {
    // GIVEN
    mockStatus({ signupEnabled: true });

    // WHEN
    renderWithProviders(<LoginView />, { workspaceId: null });

    // THEN
    expect(await screen.findByRole("link", { name: "Create one" })).toHaveAttribute(
      "href",
      "/signup",
    );
  });

  it("given an email in the URL, when the page loads, then the email field is prefilled", async () => {
    // GIVEN
    mockStatus({});
    setTestLocation("/login?email=ada%40example.com");

    // WHEN
    renderWithProviders(<LoginView />, { workspaceId: null });

    // THEN
    expect(await screen.findByLabelText("Email")).toHaveValue("ada@example.com");
  });

  it.each([
    ["/login?returnTo=%2Fcontacts%3Fpage%3D2", "/contacts?page=2"],
    ["/login?returnTo=https%3A%2F%2Fevil.example", "/"],
    ["/login", "/"],
  ])(
    "given the URL %s, when signing in, then the user lands on %s with a workspace selected",
    async (href, destination) => {
      // GIVEN
      mockStatus({});
      setCsrfCookie();
      setTestLocation(href);
      server.use(http.post(apiUrl("/api/v1/auth/login"), () => HttpResponse.json(buildMe())));
      const { user } = renderWithProviders(<LoginView />, { workspaceId: null });

      // WHEN
      await user.type(screen.getByLabelText("Email"), "ada@example.com");
      await user.type(screen.getByLabelText("Password"), "correct horse battery");
      await user.click(screen.getByRole("button", { name: "Sign in" }));

      // THEN
      await vi.waitFor(() => {
        expect(routerMock.replace).toHaveBeenCalledWith(destination);
      });
      expect(getWorkspaceId()).toBe(WORKSPACE_ID);
    },
  );

  it.each([
    [OTHER_WORKSPACE_ID, OTHER_WORKSPACE_ID],
    ["99999999-9999-4999-8999-999999999999", WORKSPACE_ID],
  ])(
    "given the stored workspace %s, when signing in, then the workspace %s is selected",
    async (storedId, expected) => {
      // GIVEN
      mockStatus({});
      setCsrfCookie();
      setTestLocation("/login?returnTo=%2Fcampaigns%2Fcmp1");
      server.use(http.post(apiUrl("/api/v1/auth/login"), () => HttpResponse.json(buildMe())));
      const { user } = renderWithProviders(<LoginView />, { workspaceId: storedId });

      // WHEN
      await user.type(screen.getByLabelText("Email"), "ada@example.com");
      await user.type(screen.getByLabelText("Password"), "correct horse battery");
      await user.click(screen.getByRole("button", { name: "Sign in" }));

      // THEN
      await vi.waitFor(() => {
        expect(routerMock.replace).toHaveBeenCalledWith("/campaigns/cmp1");
      });
      expect(getWorkspaceId()).toBe(expected);
    },
  );
});
