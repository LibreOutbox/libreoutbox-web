import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { getWorkspaceId } from "@/lib/api/workspace-store";
import type { Role } from "@/lib/auth/permissions";
import { VERSION_META_NAME } from "@/lib/dashboard-version";
import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { buildMe, OTHER_WORKSPACE_ID, WORKSPACE_ID } from "@/testing/fixtures";
import { routerMock, setTestLocation } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";
import { stubPhoneViewport } from "@/testing/viewport";

import { AppShell } from "./app-shell";

function mockMe(role: Role, workspaces?: ReturnType<typeof buildMe>["workspaces"]) {
  const me = buildMe(role);
  server.use(
    http.get(apiUrl("/api/v1/auth/me"), () =>
      HttpResponse.json(workspaces ? { ...me, workspaces } : me),
    ),
  );
}

describe("AppShell", () => {
  it("given an owner, when the shell renders, then all sections including settings are listed", async () => {
    // GIVEN
    mockMe("OWNER");
    setTestLocation("/contacts/abc");

    // WHEN
    renderWithProviders(<AppShell>page content</AppShell>);

    // THEN
    expect(await screen.findByText("page content")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Contacts" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Sequences" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Providers" })).toHaveAttribute("href", "/providers");
    expect(screen.getByRole("link", { name: "Settings" })).toBeInTheDocument();
  });

  it("given the expanded sidebar, when the shell renders, then the wordmark links home above the workspace switcher", async () => {
    // GIVEN
    mockMe("OWNER");

    // WHEN
    renderWithProviders(<AppShell>page content</AppShell>);

    // THEN
    const sidebar = await screen.findByLabelText("Main navigation");
    const brand = within(sidebar).getByRole("link", { name: "LibreOutbox" });
    expect(brand).toHaveAttribute("href", "/");
    expect(within(brand).getByText("LibreOutbox")).toBeInTheDocument();
    const switcher = screen.getByRole("button", { name: /Switch workspace/ });
    expect(brand.compareDocumentPosition(switcher) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("given the sidebar, when it is collapsed to icons, then the brand shows only the named mascot", async () => {
    // GIVEN
    mockMe("OWNER");
    const { user } = renderWithProviders(<AppShell>page content</AppShell>);
    await screen.findByText("page content");

    // WHEN
    await user.click(screen.getByTitle("Toggle Sidebar"));

    // THEN
    const sidebar = screen.getByLabelText("Main navigation");
    const brand = within(sidebar).getByRole("link", { name: "LibreOutbox" });
    expect(within(brand).getByRole("img", { name: "LibreOutbox" })).toBeInTheDocument();
    expect(within(brand).queryByText("LibreOutbox")).not.toBeInTheDocument();
  });

  it("given a phone, when the drawer is opened and the wordmark is followed, then the drawer closes", async () => {
    // GIVEN
    stubPhoneViewport();
    mockMe("OWNER");
    const { user } = renderWithProviders(<AppShell>page content</AppShell>);
    await screen.findByText("page content");
    await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
    const drawer = await screen.findByRole("dialog");

    // WHEN
    await user.click(within(drawer).getByRole("link", { name: "LibreOutbox" }));

    // THEN
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("given a stored workspace the user left, when the shell renders, then the first membership is selected", async () => {
    // GIVEN
    mockMe("OWNER");
    window.localStorage.setItem("libreoutbox.workspaceId", "gone");

    // WHEN
    renderWithProviders(<AppShell>page content</AppShell>, { workspaceId: "gone" });

    // THEN
    expect(await screen.findByText("page content")).toBeInTheDocument();
    expect(getWorkspaceId()).toBe(WORKSPACE_ID);
  });

  it("given a user without workspaces, when the shell renders, then the create-workspace onboarding is shown", async () => {
    // GIVEN
    mockMe("OWNER", []);

    // WHEN
    renderWithProviders(<AppShell>page content</AppShell>, { workspaceId: null });

    // THEN
    expect(await screen.findByText("Welcome, Ada Lovelace")).toBeInTheDocument();
    expect(screen.queryByText("page content")).not.toBeInTheDocument();
  });

  it("given the session fails to load, when the shell renders, then an error with retry is shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/auth/me"), () =>
        HttpResponse.json(apiErrorBody(500, "INTERNAL_ERROR", "Database down"), { status: 500 }),
      ),
    );

    // WHEN
    renderWithProviders(<AppShell>page content</AppShell>);

    // THEN
    expect(await screen.findByText("Database down")).toBeInTheDocument();
  });

  it("given two workspaces, when switching from the menu, then the workspace changes and the dashboard opens", async () => {
    // GIVEN
    mockMe("OWNER");
    const { user } = renderWithProviders(<AppShell>page content</AppShell>);
    await screen.findByText("page content");

    // WHEN
    await user.click(screen.getByRole("button", { name: /Switch workspace/ }));
    await user.click(await screen.findByRole("menuitem", { name: /Side project/ }));

    // THEN
    expect(getWorkspaceId()).toBe(OTHER_WORKSPACE_ID);
    expect(routerMock.push).toHaveBeenCalledWith("/");
  });

  it.each<[Role, boolean]>([
    ["OWNER", true],
    ["EDITOR", false],
  ])(
    "given exposed versions and the role %s, when opening the account menu, then the About link is shown: %s",
    async (role, shown) => {
      // GIVEN
      mockMe(role);
      const meta = document.createElement("meta");
      meta.name = VERSION_META_NAME;
      meta.content = "1.4.1";
      document.head.append(meta);
      onTestFinished(() => {
        meta.remove();
      });
      server.use(
        http.get(apiUrl("/api/v1/system/versions"), () =>
          HttpResponse.json({ enabled: true, updateCheckEnabled: false, components: [] }),
        ),
      );
      const { user } = renderWithProviders(<AppShell notice="A notice">page content</AppShell>);
      expect(await screen.findByText("A notice")).toBeInTheDocument();

      // WHEN
      await user.click(screen.getByRole("button", { name: "Account menu" }));
      await screen.findByRole("menuitem", { name: "Sign out" });

      // THEN
      await vi.waitFor(() => {
        expect(screen.queryAllByRole("menuitem", { name: "About LibreOutbox" })).toHaveLength(
          shown ? 1 : 0,
        );
      });
    },
  );

  it("given the account menu, when signing out, then the session is ended and the login page is loaded", async () => {
    // GIVEN
    mockMe("OWNER");
    setCsrfCookie();
    let loggedOut = false;
    server.use(
      http.post(apiUrl("/api/v1/auth/logout"), () => {
        loggedOut = true;

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const assign = vi.fn();
    vi.spyOn(window, "location", "get").mockReturnValue({
      href: "http://localhost/",
      pathname: "/",
      assign,
    } as unknown as Location);
    const { user } = renderWithProviders(<AppShell>page content</AppShell>);
    await screen.findByText("page content");

    // WHEN
    await user.click(screen.getByRole("button", { name: "Account menu" }));
    await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));

    // THEN
    await vi.waitFor(() => {
      expect(assign).toHaveBeenCalledWith("/login");
    });
    expect(loggedOut).toBe(true);
  });
});
