import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiUrl, page, setCsrfCookie } from "@/testing/api";
import { buildMe } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { SuppressionsPage } from "./suppressions-page";

const BOUNCE = {
  id: "s1",
  email: "gone@example.com",
  reason: "HARD_BOUNCE",
  createdAt: "2026-11-01T00:00:00Z",
};

describe("SuppressionsPage", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given suppressions, when removing one after confirming, then it is deleted", async () => {
    // GIVEN
    let deleted = false;
    server.use(
      http.get(apiUrl("/api/v1/suppressions"), () =>
        HttpResponse.json(page(deleted ? [] : [BOUNCE])),
      ),
      http.delete(apiUrl("/api/v1/suppressions/s1"), () => {
        deleted = true;

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithProviders(<SuppressionsPage />);

    // WHEN
    await user.click(
      await screen.findByRole("button", { name: "Remove suppression for gone@example.com" }),
    );
    await user.click(await screen.findByRole("button", { name: "Remove" }));

    // THEN
    expect(await screen.findByText("No suppressed addresses")).toBeInTheDocument();
    expect(deleted).toBe(true);
  });

  it("given the add dialog, when submitting an invalid then a valid email, then the address is suppressed", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.get(apiUrl("/api/v1/suppressions"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/suppressions"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ ...BOUNCE, reason: "MANUAL" }, { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<SuppressionsPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Suppress address" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Email"), "bad");
    await user.click(within(dialog).getByRole("button", { name: "Suppress" }));
    expect(await within(dialog).findByText("Enter a valid email address.")).toBeInTheDocument();
    await user.clear(within(dialog).getByLabelText("Email"));
    await user.type(within(dialog).getByLabelText("Email"), "block@example.com");
    await user.click(within(dialog).getByRole("button", { name: "Suppress" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({ email: "block@example.com", reason: "MANUAL" });
    });
  });

  it("given a viewer, when the page loads, then no add or remove actions are offered", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("VIEWER"))),
      http.get(apiUrl("/api/v1/suppressions"), () => HttpResponse.json(page([BOUNCE]))),
    );

    // WHEN
    renderWithProviders(<SuppressionsPage />);

    // THEN
    await vi.waitFor(() => {
      expect(screen.getByText("gone@example.com")).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: /Remove suppression/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Suppress address" })).not.toBeInTheDocument();
  });
});
