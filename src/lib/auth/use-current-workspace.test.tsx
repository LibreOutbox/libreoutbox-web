import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { Can } from "@/components/can";
import { apiUrl } from "@/testing/api";
import { buildMe, OTHER_WORKSPACE_ID } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

describe("Can / usePermissions", () => {
  it("given an editor, when checking permissions, then write actions show and admin actions are hidden", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("EDITOR"))));

    // WHEN
    renderWithProviders(
      <>
        <Can permission="contacts:write">
          <button type="button">New contact</button>
        </Can>
        <Can permission="api-keys:manage" fallback={<span>Admins only</span>}>
          <button type="button">New key</button>
        </Can>
      </>,
    );

    // THEN
    expect(await screen.findByRole("button", { name: "New contact" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New key" })).not.toBeInTheDocument();
    expect(screen.getByText("Admins only")).toBeInTheDocument();
  });

  it("given the viewer workspace is selected, when checking permissions, then write actions are hidden", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("OWNER"))));

    // WHEN
    renderWithProviders(
      <Can permission="contacts:write" fallback={<span>Read only</span>}>
        <button type="button">New contact</button>
      </Can>,
      { workspaceId: OTHER_WORKSPACE_ID },
    );

    // THEN
    expect(await screen.findByText("Read only")).toBeInTheDocument();
  });
});
