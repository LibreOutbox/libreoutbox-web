import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiUrl, page, setCsrfCookie } from "@/testing/api";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { apiKeyStatus, type ApiKey } from "../api/api-keys";
import { apiKeySchema, expiryToIso, groupScopes } from "../schemas/api-key-schema";
import { ApiKeysPage } from "./api-keys-page";

const KEY: ApiKey = {
  id: "k1",
  name: "Backend",
  prefix: "lo_abc",
  scopes: ["messages:send"],
  createdAt: "2026-11-01T00:00:00Z",
};

describe("api key helpers", () => {
  it.each<[Partial<ApiKey>, string]>([
    [{}, "ACTIVE"],
    [{ revokedAt: "2026-11-02T00:00:00Z" }, "REVOKED"],
    [{ expiresAt: "2026-01-01T00:00:00Z" }, "EXPIRED"],
    [{ expiresAt: "2999-01-01T00:00:00Z" }, "ACTIVE"],
  ])("given %j, when computing the status, then it is %s", (override, status) => {
    // WHEN
    const result = apiKeyStatus({ ...KEY, ...override }, new Date("2026-11-28T00:00:00Z"));

    // THEN
    expect(result).toBe(status);
  });

  it.each([
    [{ name: "", scopes: ["messages:send"], expiresAt: "" }, "Name is required."],
    [{ name: "x", scopes: [], expiresAt: "" }, "Choose at least one scope."],
    [{ name: "x", scopes: ["members:manage"], expiresAt: "" }, "Invalid option"],
    [{ name: "x", scopes: ["messages:send"], expiresAt: "2001-01-01" }, "Choose a future date."],
  ])("given %j, when validating, then %s", (values, message) => {
    // WHEN
    const result = apiKeySchema.safeParse(values);

    // THEN
    expect(result.error?.issues[0]?.message).toContain(message);
  });

  it("given scopes, when grouping, then they are grouped by resource", () => {
    // WHEN
    const groups = groupScopes(["contacts:read", "contacts:write", "events:write"]);

    // THEN
    expect(groups).toEqual([
      { resource: "contacts", scopes: ["contacts:read", "contacts:write"] },
      { resource: "events", scopes: ["events:write"] },
    ]);
  });

  it("given no date, when converting the expiry, then it is undefined", () => {
    // WHEN
    const result = [expiryToIso(""), expiryToIso("2030-05-01")?.slice(0, 4)];

    // THEN
    expect(result).toEqual([undefined, "2030"]);
  });
});

describe("ApiKeysPage", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given the create dialog, when creating a key with an extra scope, then the secret is shown once", async () => {
    // GIVEN
    let body: { scopes?: string[] } = {};
    server.use(
      http.get(apiUrl("/api/v1/api-keys"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/api-keys"), async ({ request }) => {
        body = (await request.json()) as { scopes?: string[] };

        return HttpResponse.json({ apiKey: KEY, secret: "lo_supersecretvalue" }, { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<ApiKeysPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "Create API key" }))[0]!);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Name"), "Backend");
    await user.click(within(dialog).getByRole("checkbox", { name: "templates:read" }));
    await user.click(within(dialog).getByRole("checkbox", { name: "contacts:read" }));
    await user.click(within(dialog).getByRole("button", { name: "Create key" }));

    // THEN
    expect(await within(dialog).findByLabelText("API key secret")).toHaveValue(
      "lo_supersecretvalue",
    );
    expect(body).toMatchObject({ name: "Backend" });
    expect(body.scopes?.sort()).toEqual([
      "contacts:write",
      "events:write",
      "messages:send",
      "templates:read",
    ]);
    expect(
      within(dialog).queryByRole("checkbox", { name: "members:manage" }),
    ).not.toBeInTheDocument();

    // WHEN
    await user.click(within(dialog).getByRole("button", { name: "I have stored the key" }));

    // THEN
    expect(screen.queryByDisplayValue("lo_supersecretvalue")).not.toBeInTheDocument();
  });

  it("given an active key, when revoking it, then the key is deleted", async () => {
    // GIVEN
    let revoked = false;
    server.use(
      http.get(apiUrl("/api/v1/api-keys"), () =>
        HttpResponse.json(page([revoked ? { ...KEY, revokedAt: "2026-11-28T00:00:00Z" } : KEY])),
      ),
      http.delete(apiUrl("/api/v1/api-keys/k1"), () => {
        revoked = true;

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithProviders(<ApiKeysPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Revoke Backend" }));
    await user.click(await screen.findByRole("button", { name: "Revoke key" }));

    // THEN
    expect(await screen.findByText("Revoked")).toBeInTheDocument();
  });
});
