import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { buildMe } from "@/testing/fixtures";
import { routerMock, setTestLocation } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { SignupView } from "./signup-view";

function mockStatus(signupEnabled: boolean) {
  server.use(
    http.get(apiUrl("/api/v1/setup/status"), () =>
      HttpResponse.json({ setupRequired: false, signupEnabled }),
    ),
  );
}

describe("SignupView", () => {
  it("given sign-up is disabled, when the page loads, then it explains how to join instead", async () => {
    // GIVEN
    mockStatus(false);

    // WHEN
    renderWithProviders(<SignupView />, { workspaceId: null });

    // THEN
    expect(await screen.findByText("Sign-up is disabled")).toBeInTheDocument();
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
  });

  it("given sign-up is enabled, when an account is created, then the user continues to the safe return path", async () => {
    // GIVEN
    mockStatus(true);
    setCsrfCookie();
    setTestLocation("/signup?returnTo=%2Finvitations%2Faccept%3Ftoken%3Dabc");
    server.use(
      http.post(apiUrl("/api/v1/auth/signup"), () =>
        HttpResponse.json(buildMe("OWNER", { workspaces: [] }), { status: 201 }),
      ),
    );
    const { user } = renderWithProviders(<SignupView />, { workspaceId: null });

    // WHEN
    await user.type(await screen.findByLabelText("Your name"), "Grace");
    await user.type(screen.getByLabelText("Email"), "grace@example.com");
    await user.type(screen.getByLabelText("Password"), "a long enough passphrase");
    await user.type(screen.getByLabelText("Confirm password"), "a long enough passphrase");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith("/invitations/accept?token=abc");
    });
  });

  it("given an email that is already registered, when submitting, then the conflict is reported", async () => {
    // GIVEN
    mockStatus(true);
    setCsrfCookie();
    server.use(
      http.post(apiUrl("/api/v1/auth/signup"), () =>
        HttpResponse.json(
          apiErrorBody(409, "CONFLICT", "An account with this email already exists."),
          { status: 409 },
        ),
      ),
    );
    const { user } = renderWithProviders(<SignupView />, { workspaceId: null });

    // WHEN
    await user.type(await screen.findByLabelText("Your name"), "Grace");
    await user.type(screen.getByLabelText("Email"), "grace@example.com");
    await user.type(screen.getByLabelText("Password"), "a long enough passphrase");
    await user.type(screen.getByLabelText("Confirm password"), "a different passphrase!");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Confirm password"));
    await user.type(screen.getByLabelText("Confirm password"), "a long enough passphrase");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    // THEN
    expect(
      await screen.findByText("An account with this email already exists."),
    ).toBeInTheDocument();
  });
});
