import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { getWorkspaceId } from "@/lib/api/workspace-store";
import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { buildMe } from "@/testing/fixtures";
import { routerMock, setTestLocation } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { AcceptInvitationView } from "./accept-invitation-view";

const NEW_WORKSPACE = {
  id: "33333333-3333-4333-8333-333333333333",
  name: "New team",
  slug: "new-team",
  role: "EDITOR" as const,
};

function signedOut() {
  server.use(
    http.get(apiUrl("/api/v1/auth/me"), () =>
      HttpResponse.json(apiErrorBody(401, "UNAUTHENTICATED"), { status: 401 }),
    ),
  );
}

const INVITATION = {
  workspaceName: "New team",
  email: "ada@example.com",
  role: "EDITOR",
  expiresAt: "2099-01-01T00:00:00Z",
};

describe("AcceptInvitationView", () => {
  beforeEach(() => {
    setCsrfCookie();
    server.use(
      http.post(apiUrl("/api/v1/invitations/lookup"), () => HttpResponse.json(INVITATION)),
      http.get(apiUrl("/api/v1/setup/status"), () =>
        HttpResponse.json({ setupRequired: false, signupEnabled: true }),
      ),
    );
  });

  it("given a link without a token, when the page loads, then it explains the link is incomplete", () => {
    // GIVEN
    setTestLocation("/invitations/accept");

    // WHEN
    renderWithProviders(<AcceptInvitationView />, { workspaceId: null });

    // THEN
    expect(screen.getByText("Invitation link incomplete")).toBeInTheDocument();
  });

  it("given a signed-out visitor, when choosing to sign in, then sign-in keeps the invitation as the return path and prefills the email", async () => {
    // GIVEN
    signedOut();
    setTestLocation("/invitations/accept?token=tok_123");
    const { user } = renderWithProviders(<AcceptInvitationView />, { workspaceId: null });

    // WHEN
    await user.click(await screen.findByRole("tab", { name: "I have an account" }));

    // THEN
    expect(screen.getByText("Join New team")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in to accept" })).toHaveAttribute(
      "href",
      "/login?returnTo=%2Finvitations%2Faccept%3Ftoken%3Dtok_123&email=ada%40example.com",
    );
  });

  it("given a signed-out visitor, when the page loads, then the invited email is shown read-only", async () => {
    // GIVEN
    signedOut();
    setTestLocation("/invitations/accept?token=tok_123");

    // WHEN
    renderWithProviders(<AcceptInvitationView />, { workspaceId: null });

    // THEN
    const email = await screen.findByLabelText("Email");
    expect(email).toHaveValue("ada@example.com");
    expect(email).toHaveAttribute("readonly");
    expect(screen.getByText("Editor")).toBeInTheDocument();
  });

  it("given an unknown, expired or used token, when the page loads, then a clear error is shown", async () => {
    // GIVEN
    setTestLocation("/invitations/accept?token=tok_old");
    server.use(
      http.post(apiUrl("/api/v1/invitations/lookup"), () =>
        HttpResponse.json(apiErrorBody(404, "NOT_FOUND"), { status: 404 }),
      ),
    );

    // WHEN
    renderWithProviders(<AcceptInvitationView />, { workspaceId: null });

    // THEN
    expect(await screen.findByText("This invitation is no longer valid")).toBeInTheDocument();
  });

  it("given the lookup fails unexpectedly, when retrying, then the invitation is shown", async () => {
    // GIVEN
    setTestLocation("/invitations/accept?token=tok_123");
    let calls = 0;
    server.use(
      http.post(apiUrl("/api/v1/invitations/lookup"), () => {
        calls += 1;

        return calls === 1
          ? HttpResponse.json(apiErrorBody(500, "INTERNAL_ERROR"), { status: 500 })
          : HttpResponse.json(INVITATION);
      }),
    );
    const { user } = renderWithProviders(<AcceptInvitationView />, { workspaceId: null });

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Try again" }));

    // THEN
    expect(
      await screen.findByRole("button", { name: "Join New team as Editor" }),
    ).toBeInTheDocument();
  });

  it("given a user signed in with another email, when the page loads, then signing out leads to the account choices", async () => {
    // GIVEN
    setTestLocation("/invitations/accept?token=tok_123");
    let signedIn = true;
    server.use(
      http.post(apiUrl("/api/v1/invitations/lookup"), () =>
        HttpResponse.json({ ...INVITATION, email: "linus@example.com" }),
      ),
      http.get(apiUrl("/api/v1/auth/me"), () =>
        signedIn
          ? HttpResponse.json(buildMe())
          : HttpResponse.json(apiErrorBody(401, "UNAUTHENTICATED"), { status: 401 }),
      ),
      http.post(apiUrl("/api/v1/auth/logout"), () => {
        signedIn = false;

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithProviders(<AcceptInvitationView />, { workspaceId: null });

    // WHEN
    expect(await screen.findByText("This invitation is for a different email")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sign out and continue" }));

    // THEN
    expect(await screen.findByRole("tab", { name: "Create account" })).toBeInTheDocument();
    expect(signedIn).toBe(false);
  });

  it("given a visitor without an account, when registering with the invitation, then the account is created and the workspace selected", async () => {
    // GIVEN
    signedOut();
    setCsrfCookie();
    setTestLocation("/invitations/accept?token=tok_123");
    let body: unknown;
    server.use(
      http.post(apiUrl("/api/v1/invitations/register"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(
          {
            user: { id: "u-9", email: "new@example.com", displayName: "Linus" },
            workspaces: [NEW_WORKSPACE],
          },
          { status: 201 },
        );
      }),
    );
    const { user } = renderWithProviders(<AcceptInvitationView />, { workspaceId: null });

    // WHEN
    await user.type(await screen.findByLabelText("Your name"), "Linus");
    await user.type(screen.getByLabelText("Password"), "a long passphrase");
    await user.type(screen.getByLabelText("Confirm password"), "a long passphrase");
    await user.click(screen.getByRole("button", { name: "Create account and join" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith("/");
    });
    expect(body).toEqual({ token: "tok_123", displayName: "Linus", password: "a long passphrase" });
    expect(getWorkspaceId()).toBe(NEW_WORKSPACE.id);
  });

  it.each([
    ["CONFLICT", 409, "An account with this email already exists."],
    ["NOT_FOUND", 404, "invalid, expired or has already been used"],
  ])(
    "given the API answers %s, when registering, then it is explained",
    async (code, status, message) => {
      // GIVEN
      signedOut();
      setCsrfCookie();
      setTestLocation("/invitations/accept?token=tok_123");
      server.use(
        http.post(apiUrl("/api/v1/invitations/register"), () =>
          HttpResponse.json(apiErrorBody(status, code), { status }),
        ),
      );
      const { user } = renderWithProviders(<AcceptInvitationView />, { workspaceId: null });

      // WHEN
      await user.type(await screen.findByLabelText("Your name"), "Linus");
      await user.type(screen.getByLabelText("Password"), "a long passphrase");
      await user.type(screen.getByLabelText("Confirm password"), "a long passphrase");
      await user.click(screen.getByRole("button", { name: "Create account and join" }));

      // THEN
      expect(await screen.findByText(new RegExp(message))).toBeInTheDocument();
    },
  );

  it("given a signed-in user, when accepting, then the joined workspace is selected", async () => {
    // GIVEN
    setCsrfCookie();
    setTestLocation("/invitations/accept?token=tok_123");
    let body: unknown;
    server.use(
      http.post(apiUrl("/api/v1/invitations/accept"), async ({ request }) => {
        body = await request.json();
        const me = buildMe();

        return HttpResponse.json([...me.workspaces, NEW_WORKSPACE]);
      }),
    );
    const { user } = renderWithProviders(<AcceptInvitationView />, { workspaceId: null });

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Join New team as Editor" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith("/");
    });
    expect(body).toEqual({ token: "tok_123" });
    expect(getWorkspaceId()).toBe(NEW_WORKSPACE.id);
  });

  it.each([
    ["FORBIDDEN", 403, "but you are signed in as ada@example.com"],
    ["NOT_FOUND", 404, "invalid, expired or has already been used"],
    ["CONFLICT", 409, "Already a member."],
  ])(
    "given the API answers %s, when accepting, then an explanation is shown",
    async (code, status, message) => {
      // GIVEN
      setCsrfCookie();
      setTestLocation("/invitations/accept?token=tok_123");
      server.use(
        http.post(apiUrl("/api/v1/invitations/accept"), () =>
          HttpResponse.json(apiErrorBody(status, code, "Already a member."), { status }),
        ),
      );
      const { user } = renderWithProviders(<AcceptInvitationView />, { workspaceId: null });

      // WHEN
      await user.click(await screen.findByRole("button", { name: "Join New team as Editor" }));

      // THEN
      expect(await screen.findByText(new RegExp(message))).toBeInTheDocument();
    },
  );
});
