import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { getWorkspaceId } from "@/lib/api/workspace-store";
import { apiUrl, page, setCsrfCookie } from "@/testing/api";
import { buildMe, buildWorkspace, WORKSPACE_ID } from "@/testing/fixtures";
import { routerMock } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { WorkspaceSettingsPage } from "./workspace-settings-page";

const WORKSPACE = buildWorkspace();

describe("WorkspaceSettingsPage", () => {
  beforeEach(() => {
    setCsrfCookie();
    server.use(
      http.get(apiUrl(`/api/v1/workspaces/${WORKSPACE_ID}`), () => HttpResponse.json(WORKSPACE)),
      http.get(apiUrl("/api/v1/providers"), () =>
        HttpResponse.json(
          page([{ id: "conn1", name: "SMTP", fromEmail: "hi@acme.io", default: true }]),
        ),
      ),
    );
  });

  it("given an owner, when saving a new name, then the workspace is patched and the default provider is shown", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.patch(apiUrl(`/api/v1/workspaces/${WORKSPACE_ID}`), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ ...WORKSPACE, name: "Acme Inc" });
      }),
    );
    const { user } = renderWithProviders(<WorkspaceSettingsPage />);
    const name = await screen.findByLabelText("Workspace name");
    await vi.waitFor(() => {
      expect(name).toBeEnabled();
    });

    // WHEN
    await user.clear(name);
    await user.type(name, "Acme Inc");
    expect(await screen.findByText("SMTP <hi@acme.io>")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({ name: "Acme Inc", timezone: "UTC" });
    });
  });

  it("given an owner, when deleting with the right name typed, then the workspace is deleted", async () => {
    // GIVEN
    let deleted = false;
    server.use(
      http.delete(apiUrl(`/api/v1/workspaces/${WORKSPACE_ID}`), () => {
        deleted = true;

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithProviders(<WorkspaceSettingsPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Delete workspace" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.type(within(dialog).getByLabelText("Workspace name"), "Acm");
    await user.click(within(dialog).getByRole("button", { name: "Delete forever" }));
    expect(within(dialog).getByText("The name does not match.")).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText("Workspace name"), "e");
    await user.click(within(dialog).getByRole("button", { name: "Delete forever" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/");
    });
    expect(deleted).toBe(true);
    expect(getWorkspaceId()).not.toBe(WORKSPACE_ID);
  });

  it("given an admin, when viewing settings, then fields are read-only and deletion is hidden", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("ADMIN"))));

    // WHEN
    renderWithProviders(<WorkspaceSettingsPage />);

    // THEN
    expect(
      await screen.findByText("Only owners can change workspace settings."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete workspace" })).not.toBeInTheDocument();
  });

  it("given an owner, when turning on transactional click tracking, then only tracking is patched", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.patch(apiUrl(`/api/v1/workspaces/${WORKSPACE_ID}`), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({
          ...WORKSPACE,
          tracking: { ...WORKSPACE.tracking, transactionalClicks: true },
        });
      }),
    );
    const { user } = renderWithProviders(<WorkspaceSettingsPage />);
    const transactional = within(
      await screen.findByRole("group", { name: "Transactional emails" }),
    );
    const clicks = transactional.getByRole("switch", { name: "Track clicks" });
    await vi.waitFor(() => {
      expect(clicks).toBeEnabled();
    });

    // WHEN
    expect(clicks).not.toBeChecked();
    await user.click(clicks);
    await user.click(screen.getByRole("button", { name: "Save tracking" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({
        tracking: {
          marketingOpens: true,
          marketingClicks: true,
          transactionalOpens: true,
          transactionalClicks: true,
        },
      });
    });
    expect(await screen.findByText("Tracking settings saved")).toBeInTheDocument();
  });

  it("given the defaults, when the page loads, then marketing tracking and transactional opens are on", async () => {
    // WHEN
    renderWithProviders(<WorkspaceSettingsPage />);

    // THEN
    const marketing = within(await screen.findByRole("group", { name: "Marketing emails" }));
    expect(marketing.getByRole("switch", { name: "Track opens" })).toBeChecked();
    expect(marketing.getByRole("switch", { name: "Track clicks" })).toBeChecked();
    const transactional = within(screen.getByRole("group", { name: "Transactional emails" }));
    expect(transactional.getByRole("switch", { name: "Track opens" })).toBeChecked();
    expect(transactional.getByRole("switch", { name: "Track clicks" })).not.toBeChecked();
  });

  it("given an editor, when the page loads, then the tracking switches are read-only", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("EDITOR"))));

    // WHEN
    renderWithProviders(<WorkspaceSettingsPage />);

    // THEN
    const marketing = within(await screen.findByRole("group", { name: "Marketing emails" }));
    await vi.waitFor(() => {
      expect(marketing.getByRole("switch", { name: "Track opens" })).toBeDisabled();
    });
    expect(screen.queryByRole("button", { name: "Save tracking" })).not.toBeInTheDocument();
  });
});
