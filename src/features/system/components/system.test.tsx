import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import type { Role } from "@/lib/auth/permissions";
import { VERSION_META_NAME } from "@/lib/dashboard-version";
import { apiErrorBody, apiUrl } from "@/testing/api";
import { buildMe } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import type { SystemVersions } from "../api/versions";
import { AboutPage } from "./about-page";
import { UpdateNotice } from "./update-notice";

const VERSIONS_URL = apiUrl("/api/v1/system/versions");

function exposeDashboardVersion(version = "1.4.1") {
  const meta = document.createElement("meta");
  meta.name = VERSION_META_NAME;
  meta.content = version;
  document.head.append(meta);
}

function versions(overrides: Partial<SystemVersions> = {}): SystemVersions {
  return {
    enabled: true,
    updateCheckEnabled: true,
    updatesCheckedAt: "2026-12-28T10:00:00Z",
    components: [
      {
        component: "SERVER",
        running: ["2.4.1"],
        latest: "2.5.0",
        releaseUrl: "https://example.com/server",
      },
      {
        component: "DASHBOARD",
        running: [],
        latest: "1.4.1",
        releaseUrl: "https://example.com/dashboard",
      },
      { component: "RENDERER", running: [] },
    ],
    ...overrides,
  };
}

function serve(body: SystemVersions) {
  const requests = vi.fn();
  server.use(
    http.get(VERSIONS_URL, () => {
      requests();

      return HttpResponse.json(body);
    }),
  );

  return requests;
}

function signInAs(role: Role) {
  server.use(http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe(role))));
}

afterEach(() => {
  document.querySelector(`meta[name="${VERSION_META_NAME}"]`)?.remove();
});

describe("AboutPage", () => {
  it("given an owner, when opening the page, then each component shows its versions and status", async () => {
    // GIVEN
    exposeDashboardVersion();
    serve(versions());

    // WHEN
    renderWithProviders(<AboutPage />);

    // THEN
    const serverRow = await screen.findByRole("row", { name: /^Server/ });
    expect(within(serverRow).getByText("2.4.1")).toBeInTheDocument();
    expect(within(serverRow).getByText("Update available")).toBeInTheDocument();
    expect(within(serverRow).getByRole("link", { name: /release notes/ })).toHaveAttribute(
      "href",
      "https://example.com/server",
    );
    expect(
      within(screen.getByRole("row", { name: /^Dashboard/ })).getByText("Up to date"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("row", { name: /^Renderer/ })).getAllByText("Unknown"),
    ).toHaveLength(3);
    expect(screen.getByText(/^Checked for updates/)).toBeInTheDocument();
  });

  it.each<[Partial<SystemVersions>, RegExp]>([
    [{ updateCheckEnabled: false, updatesCheckedAt: undefined }, /does not check for updates/],
    [{ updatesCheckedAt: undefined }, /could not be loaded/],
  ])("given %j, when opening the page, then it says %s", async (overrides, text) => {
    // GIVEN
    exposeDashboardVersion();
    serve(versions(overrides));

    // WHEN
    renderWithProviders(<AboutPage />);

    // THEN
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it("given versions turned off on the server, when opening the page, then none are shown", async () => {
    // GIVEN
    exposeDashboardVersion();
    serve({ enabled: false, updateCheckEnabled: false, components: [] });

    // WHEN
    renderWithProviders(<AboutPage />);

    // THEN
    expect(await screen.findByText("Versions are not available")).toBeInTheDocument();
    expect(screen.queryByText("1.4.1")).not.toBeInTheDocument();
  });

  it("given a server without the endpoint, when opening the page, then versions are not available", async () => {
    // GIVEN
    exposeDashboardVersion();
    server.use(
      http.get(VERSIONS_URL, () =>
        HttpResponse.json(apiErrorBody(404, "NOT_FOUND"), { status: 404 }),
      ),
    );

    // WHEN
    renderWithProviders(<AboutPage />);

    // THEN
    expect(await screen.findByText("Versions are not available")).toBeInTheDocument();
  });

  it("given a failing server, when retrying, then the versions load", async () => {
    // GIVEN
    exposeDashboardVersion();
    server.use(
      http.get(VERSIONS_URL, () =>
        HttpResponse.json(apiErrorBody(500, "INTERNAL_ERROR"), { status: 500 }),
      ),
    );
    const { user } = renderWithProviders(<AboutPage />);
    const retry = await screen.findByRole("button", { name: "Try again" });
    serve(versions());

    // WHEN
    await user.click(retry);

    // THEN
    expect(await screen.findByRole("row", { name: /^Server/ })).toBeInTheDocument();
  });
});

describe("versions access", () => {
  it.each<[string, Role, boolean]>([
    ["an editor", "EDITOR", true],
    ["a viewer", "VIEWER", true],
    ["an owner of a dashboard with versions turned off", "OWNER", false],
  ])("given %s, when opening the page, then nothing is requested", async (_, role, exposed) => {
    // GIVEN
    signInAs(role);
    const requests = serve(versions());

    if (exposed) {
      exposeDashboardVersion();
    }

    // WHEN
    renderWithProviders(<AboutPage />);

    // THEN
    expect(await screen.findByText("Versions are not available")).toBeInTheDocument();
    expect(requests).not.toHaveBeenCalled();
  });
});

describe("UpdateNotice", () => {
  it("given a minor update, when dismissed, then it stays away until a newer release", async () => {
    // GIVEN
    exposeDashboardVersion();
    serve(versions());
    const first = renderWithProviders(<UpdateNotice />);
    expect(await screen.findByText(/Server 2.5.0/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View versions" })).toHaveAttribute("href", "/about");

    // WHEN
    await first.user.click(screen.getByRole("button", { name: "Dismiss update notice" }));
    expect(screen.queryByText(/Server 2.5.0/)).not.toBeInTheDocument();
    first.unmount();
    const requests = serve(versions());
    const second = renderWithProviders(<UpdateNotice />);
    await waitFor(() => {
      expect(requests).toHaveBeenCalled();
    });
    expect(screen.queryByText(/Server/)).not.toBeInTheDocument();
    second.unmount();
    serve(
      versions({
        components: [
          { component: "SERVER", running: ["2.4.1"], latest: "2.6.0", releaseUrl: "https://a.b" },
        ],
      }),
    );
    renderWithProviders(<UpdateNotice />);

    // THEN
    expect(await screen.findByText(/Server 2.6.0/)).toBeInTheDocument();
  });

  it("given a patch with a security fix, when rendered, then it is announced as a security update", async () => {
    // GIVEN
    exposeDashboardVersion();
    serve(
      versions({
        components: [
          {
            component: "SERVER",
            running: ["2.4.1"],
            latest: "2.4.2",
            releaseUrl: "https://a.b",
            minimumSecure: "2.4.2",
          },
          { component: "RENDERER", running: ["1.0.4"], latest: "1.1.0", releaseUrl: "https://a.b" },
        ],
      }),
    );

    // WHEN
    renderWithProviders(<UpdateNotice />);

    // THEN
    expect(await screen.findByRole("complementary")).toHaveTextContent(
      "Security update available: Server 2.4.2. Also available: Renderer 1.1.0.",
    );
  });

  it("given only a plain patch, when rendered, then there is no notice", async () => {
    // GIVEN
    exposeDashboardVersion();
    const requests = serve(
      versions({
        components: [
          { component: "SERVER", running: ["2.4.1"], latest: "2.4.2", releaseUrl: "https://a.b" },
        ],
      }),
    );

    // WHEN
    renderWithProviders(<UpdateNotice />);

    // THEN
    await waitFor(() => {
      expect(requests).toHaveBeenCalled();
    });
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("given unreadable stored dismissals, when rendered, then the notice is shown", async () => {
    // GIVEN
    window.localStorage.setItem("libreoutbox.dismissedUpdates", "{broken");
    exposeDashboardVersion();
    serve(versions());

    // WHEN
    renderWithProviders(<UpdateNotice />);

    // THEN
    expect(await screen.findByText(/Server 2.5.0/)).toBeInTheDocument();
  });
});
