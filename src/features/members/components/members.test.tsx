import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiUrl, page, setCsrfCookie } from "@/testing/api";
import { buildMe, WORKSPACE_ID } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { MembersPage } from "./members-page";

const BASE = `/api/v1/workspaces/${WORKSPACE_ID}`;
const MEMBERS = [
  {
    userId: "u-1",
    email: "ada@example.com",
    displayName: "Ada Lovelace",
    role: "OWNER",
    joinedAt: "2026-01-01T00:00:00Z",
  },
  {
    userId: "u-2",
    email: "grace@example.com",
    displayName: "Grace Hopper",
    role: "EDITOR",
    joinedAt: "2026-02-01T00:00:00Z",
  },
];

describe("MembersPage", () => {
  beforeEach(() => {
    setCsrfCookie();
    server.use(
      http.get(apiUrl(`${BASE}/members`), () => HttpResponse.json(page(MEMBERS))),
      http.get(apiUrl(`${BASE}/invitations`), () =>
        HttpResponse.json(
          page([
            {
              id: "i1",
              email: "new@example.com",
              role: "VIEWER",
              createdAt: "2026-11-28T00:00:00Z",
              expiresAt: "2026-12-05T00:00:00Z",
            },
          ]),
        ),
      ),
    );
  });

  it("given an owner, when changing a member's role, then the role is patched", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.patch(apiUrl(`${BASE}/members/u-2`), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ ...MEMBERS[1], role: "ADMIN" });
      }),
    );
    const { user } = renderWithProviders(<MembersPage />);
    await screen.findByText("new@example.com");

    // WHEN
    await user.selectOptions(screen.getByLabelText("Role for grace@example.com"), "ADMIN");

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({ role: "ADMIN" });
    });
    expect(
      screen.queryByRole("button", { name: "Remove ada@example.com" }),
    ).not.toBeInTheDocument();
  });

  it("given the invite dialog, when inviting, then the accept link is shown once and forgotten on close", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.post(apiUrl(`${BASE}/invitations`), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(
          {
            invitation: { id: "i2", email: "linus@example.com", role: "EDITOR" },
            acceptUrl: "https://app.example.com/invitations/accept?token=secret-token",
          },
          { status: 201 },
        );
      }),
    );
    const { user } = renderWithProviders(<MembersPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Invite member" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Email"), "linus@example.com");
    await user.click(within(dialog).getByRole("button", { name: "Create invitation" }));

    // THEN
    expect(await within(dialog).findByLabelText("Invitation link")).toHaveValue(
      "https://app.example.com/invitations/accept?token=secret-token",
    );
    expect(body).toEqual({ email: "linus@example.com", role: "EDITOR" });

    // WHEN
    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    await user.click(screen.getByRole("button", { name: "Invite member" }));

    // THEN
    expect(await screen.findByLabelText("Email")).toHaveValue("");
    expect(screen.queryByText(/secret-token/)).not.toBeInTheDocument();
  });

  it("given a pending invitation, when revoking, then it is deleted", async () => {
    // GIVEN
    let revoked = false;
    server.use(
      http.delete(apiUrl(`${BASE}/invitations/i1`), () => {
        revoked = true;

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithProviders(<MembersPage />);

    // WHEN
    await user.click(
      await screen.findByRole("button", { name: "Revoke invitation for new@example.com" }),
    );
    await user.click(
      await within(await screen.findByRole("alertdialog")).findByRole("button", { name: "Revoke" }),
    );

    // THEN
    await vi.waitFor(() => {
      expect(revoked).toBe(true);
    });
  });

  it("given an admin, when inviting, then the owner role is not offered", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("ADMIN"))));
    const { user } = renderWithProviders(<MembersPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Invite member" }));

    // THEN
    const options = within(await screen.findByLabelText("Role"))
      .getAllByRole("option")
      .map((option) => option.getAttribute("value"));
    expect(options).toEqual(["ADMIN", "EDITOR", "VIEWER"]);
    expect(screen.getByText("Owner")).toBeInTheDocument();
  });

  it("given a viewer, when the page loads, then members are read-only and invitations are not requested", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("VIEWER"))),
      http.get(apiUrl(`${BASE}/invitations`), () =>
        HttpResponse.json({ status: 403, code: "FORBIDDEN" }, { status: 403 }),
      ),
    );

    // WHEN
    renderWithProviders(<MembersPage />);

    // THEN
    expect(await screen.findByText("Grace Hopper")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Invite member" })).not.toBeInTheDocument();
    expect(screen.queryByText("Pending invitations")).not.toBeInTheDocument();
  });
});
