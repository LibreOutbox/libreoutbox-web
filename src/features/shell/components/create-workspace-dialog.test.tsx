import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { Button } from "@/components/ui/button";
import { getWorkspaceId } from "@/lib/api/workspace-store";
import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { routerMock } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { CreateWorkspaceDialog } from "./create-workspace-dialog";

describe("CreateWorkspaceDialog", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given a name and timezone, when creating, then the new workspace is selected", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.post(apiUrl("/api/v1/workspaces"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(
          {
            id: "ws-new",
            name: "Beta",
            slug: "beta",
            timezone: "UTC",
            role: "OWNER",
            createdAt: "2026-11-28T10:00:00Z",
          },
          { status: 201 },
        );
      }),
    );
    const { user } = renderWithProviders(<CreateWorkspaceDialog trigger={<Button>Open</Button>} />);

    // WHEN
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.type(screen.getByLabelText("Name"), "Beta");
    await user.selectOptions(screen.getByLabelText("Timezone"), "UTC");
    await user.click(screen.getByRole("button", { name: "Create workspace" }));

    // THEN
    await vi.waitFor(() => {
      expect(getWorkspaceId()).toBe("ws-new");
    });
    expect(body).toEqual({ name: "Beta", timezone: "UTC" });
    expect(routerMock.push).toHaveBeenCalledWith("/");
  });

  it("given an empty name, when creating, then the field is required", async () => {
    // GIVEN
    const { user } = renderWithProviders(<CreateWorkspaceDialog trigger={<Button>Open</Button>} />);

    // WHEN
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.click(screen.getByRole("button", { name: "Create workspace" }));

    // THEN
    expect(await screen.findByText("Workspace name is required.")).toBeInTheDocument();
  });

  it("given the API rejects the name, when creating, then the field error is shown", async () => {
    // GIVEN
    server.use(
      http.post(apiUrl("/api/v1/workspaces"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            { field: "name", message: "is reserved" },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = renderWithProviders(<CreateWorkspaceDialog trigger={<Button>Open</Button>} />);

    // WHEN
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.type(screen.getByLabelText("Name"), "admin");
    await user.click(screen.getByRole("button", { name: "Create workspace" }));

    // THEN
    expect(await screen.findByText("Is reserved.")).toBeInTheDocument();
  });
});
