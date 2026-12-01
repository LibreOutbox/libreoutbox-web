import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { getWorkspaceId } from "@/lib/api/workspace-store";
import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { buildMe, WORKSPACE_ID } from "@/testing/fixtures";
import { routerMock } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { SetupView } from "./setup-view";

function mockStatus(setupRequired: boolean) {
  server.use(
    http.get(apiUrl("/api/v1/setup/status"), () =>
      HttpResponse.json({ setupRequired, signupEnabled: false }),
    ),
  );
}

async function fillForm(user: ReturnType<typeof renderWithProviders>["user"], code = "") {
  if (code) {
    await user.type(await screen.findByLabelText("Setup code"), code);
  }

  await user.type(await screen.findByLabelText("Your name"), "Ada Lovelace");
  await user.type(screen.getByLabelText("Email"), "ada@example.com");
  await user.type(screen.getByLabelText("Password"), "correct horse battery");
  await user.type(screen.getByLabelText("Confirm password"), "correct horse battery");
  await user.type(screen.getByLabelText("Workspace name"), "Acme");
}

describe("SetupView", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given setup was already completed, when the page loads, then it redirects to the login page", async () => {
    // GIVEN
    mockStatus(false);

    // WHEN
    renderWithProviders(<SetupView />, { workspaceId: null });

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith("/login");
    });
  });

  it("given first-run setup is required, when asking where the setup code is, then the log command is shown", async () => {
    // GIVEN
    mockStatus(true);
    const { user } = renderWithProviders(<SetupView />, { workspaceId: null });

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Where is the setup code?" }));

    // THEN
    expect(screen.getByText(/docker compose logs libreoutbox/)).toBeInTheDocument();
  });

  it("given first-run setup is required, when the form is completed, then the owner is created with the setup code", async () => {
    // GIVEN
    mockStatus(true);
    let body: Record<string, unknown> = {};
    server.use(
      http.post(apiUrl("/api/v1/setup"), async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;

        return HttpResponse.json(buildMe(), { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<SetupView />, { workspaceId: null });

    // WHEN
    await fillForm(user, "ABCD-EFGH-JKLM");
    await user.click(screen.getByRole("button", { name: "Create owner account" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith("/");
    });
    expect(body).toMatchObject({
      displayName: "Ada Lovelace",
      email: "ada@example.com",
      password: "correct horse battery",
      workspaceName: "Acme",
      setupCode: "ABCD-EFGH-JKLM",
    });
    expect(getWorkspaceId()).toBe(WORKSPACE_ID);
  });

  it("given first-run setup is required, when the code is missing, then the form explains it is required", async () => {
    // GIVEN
    mockStatus(true);
    const { user } = renderWithProviders(<SetupView />, { workspaceId: null });

    // WHEN
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Create owner account" }));

    // THEN
    expect(await screen.findByText("Enter the setup code.")).toBeInTheDocument();
  });

  it("given a wrong setup code, when submitting, then the server field error is shown on the code field", async () => {
    // GIVEN
    mockStatus(true);
    server.use(
      http.post(apiUrl("/api/v1/setup"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            { field: "setupCode", code: "INCORRECT", message: "is incorrect" },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = renderWithProviders(<SetupView />, { workspaceId: null });

    // WHEN
    await fillForm(user, "wrong");
    await user.click(screen.getByRole("button", { name: "Create owner account" }));

    // THEN
    expect(await screen.findByText("Is incorrect.")).toBeInTheDocument();
  });

  it("given too many wrong codes, when submitting, then the form explains how to recover", async () => {
    // GIVEN
    mockStatus(true);
    server.use(
      http.post(apiUrl("/api/v1/setup"), () =>
        HttpResponse.json(apiErrorBody(429, "RATE_LIMITED", "Too many"), { status: 429 }),
      ),
    );
    const { user } = renderWithProviders(<SetupView />, { workspaceId: null });

    // WHEN
    await fillForm(user, "wrong");
    await user.click(screen.getByRole("button", { name: "Create owner account" }));

    // THEN
    expect(await screen.findByText(/Too many wrong codes/)).toBeInTheDocument();
  });

  it("given setup was completed meanwhile, when submitting, then it goes to the login page", async () => {
    // GIVEN
    mockStatus(true);
    server.use(
      http.post(apiUrl("/api/v1/setup"), () =>
        HttpResponse.json(apiErrorBody(410, "SETUP_COMPLETED", "Done"), { status: 410 }),
      ),
    );
    const { user } = renderWithProviders(<SetupView />, { workspaceId: null });

    // WHEN
    await fillForm(user, "ABCD-EFGH-JKLM");
    await user.click(screen.getByRole("button", { name: "Create owner account" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith("/login");
    });
  });

  it("given the status cannot be loaded, when the page loads, then an error with retry is shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/setup/status"), () =>
        HttpResponse.json(apiErrorBody(500, "INTERNAL_ERROR", "Boom"), { status: 500 }),
      ),
    );

    // WHEN
    renderWithProviders(<SetupView />, { workspaceId: null });

    // THEN
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
