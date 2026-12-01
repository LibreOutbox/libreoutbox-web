import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { buildMe } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { AccountPage } from "./account-page";

async function fillPassword(
  user: ReturnType<typeof renderWithProviders>["user"],
  current: string,
  next: string,
  confirm: string,
) {
  await user.type(await screen.findByLabelText("Current password"), current);
  await user.type(screen.getByLabelText("New password"), next);
  await user.type(screen.getByLabelText("Confirm new password"), confirm);
  await user.click(screen.getByRole("button", { name: "Change password" }));
}

describe("AccountPage", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given a new display name, when saving, then the profile is patched", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.patch(apiUrl("/api/v1/auth/me"), async ({ request }) => {
        body = await request.json();
        const me = buildMe();

        return HttpResponse.json({ ...me, user: { ...me.user, displayName: "Ada King" } });
      }),
    );
    const { user } = renderWithProviders(<AccountPage />);
    const name = await screen.findByLabelText("Display name");

    // WHEN
    await user.clear(name);
    await user.type(name, "Ada King");
    await user.click(screen.getByRole("button", { name: "Save profile" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({ displayName: "Ada King" });
    });
  });

  it.each([
    ["old password!!", "short", "short", "Use at least 12 characters."],
    ["old password!!", "a new long password", "different value!", "Passwords do not match."],
    [
      "same password!!",
      "same password!!",
      "same password!!",
      "Choose a password different from the current one.",
    ],
  ])(
    "given current %j and new %j, when submitting, then %s",
    async (current, next, confirm, message) => {
      // GIVEN
      const { user } = renderWithProviders(<AccountPage />);

      // WHEN
      await fillPassword(user, current, next, confirm);

      // THEN
      expect(await screen.findByText(message)).toBeInTheDocument();
    },
  );

  it("given a too short new password, when submitting, then the error replaces the length hint", async () => {
    // GIVEN
    const { user } = renderWithProviders(<AccountPage />);
    expect(await screen.findByText("At least 12 characters.")).toBeInTheDocument();

    // WHEN
    await fillPassword(user, "old password!!", "short", "short");

    // THEN
    expect(await screen.findByText("Use at least 12 characters.")).toBeInTheDocument();
    expect(screen.queryByText("At least 12 characters.")).not.toBeInTheDocument();
  });

  it("given a wrong current password, when changing, then the current password field explains it", async () => {
    // GIVEN
    server.use(
      http.post(apiUrl("/api/v1/auth/password"), () =>
        HttpResponse.json(apiErrorBody(403, "FORBIDDEN", "Forbidden"), { status: 403 }),
      ),
    );
    const { user } = renderWithProviders(<AccountPage />);

    // WHEN
    await fillPassword(user, "wrong password!", "a new long password", "a new long password");

    // THEN
    expect(await screen.findByText("The current password is incorrect.")).toBeInTheDocument();
  });

  it("given valid passwords, when changing, then the form is cleared", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.post(apiUrl("/api/v1/auth/password"), async ({ request }) => {
        body = await request.json();

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithProviders(<AccountPage />);

    // WHEN
    await fillPassword(user, "old password!!", "a new long password", "a new long password");

    // THEN
    await vi.waitFor(() => {
      expect(screen.getByLabelText("Current password")).toHaveValue("");
    });
    expect(body).toEqual({ currentPassword: "old password!!", newPassword: "a new long password" });
  });
});
