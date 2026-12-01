import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiUrl, page, setCsrfCookie } from "@/testing/api";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { webhookFormSchema } from "../schemas/webhook-schema";
import { WebhooksPage } from "./webhooks-page";

const CRM = { id: "w1", key: "crm", name: "CRM", url: "https://crm.example.com/hook" };

describe("webhookFormSchema", () => {
  it.each([
    [{ url: "ftp://x.example" }, "url"],
    [{ url: "not a url" }, "url"],
    [{ signingSecret: "short" }, "signingSecret"],
    [{ key: "has space" }, "key"],
  ])("given %j, when validating, then %s is invalid", (override, field) => {
    // WHEN
    const result = webhookFormSchema.safeParse({ ...CRM, signingSecret: "", ...override });

    // THEN
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });
});

describe("WebhooksPage", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given the form, when creating an endpoint with a secret, then it is posted", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.get(apiUrl("/api/v1/webhook-endpoints"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/webhook-endpoints"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(CRM, { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<WebhooksPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "New endpoint" }))[0]!);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Name"), "CRM");
    await user.type(within(dialog).getByLabelText("URL"), "https://crm.example.com/hook");
    await user.type(
      within(dialog).getByLabelText("Signing secret"),
      "0123456789abcdef0123456789abcdef",
    );
    await user.click(within(dialog).getByRole("button", { name: "Create endpoint" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({
        key: "crm",
        name: "CRM",
        url: "https://crm.example.com/hook",
        signingSecret: "0123456789abcdef0123456789abcdef",
      });
    });
  });

  it("given an endpoint, when editing without a secret and deleting, then the secret is kept and the endpoint removed", async () => {
    // GIVEN
    let patched: unknown;
    let deleted = false;
    server.use(
      http.get(apiUrl("/api/v1/webhook-endpoints"), () => HttpResponse.json(page([CRM]))),
      http.patch(apiUrl("/api/v1/webhook-endpoints/w1"), async ({ request }) => {
        patched = await request.json();

        return HttpResponse.json(CRM);
      }),
      http.delete(apiUrl("/api/v1/webhook-endpoints/w1"), () => {
        deleted = true;

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithProviders(<WebhooksPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Edit CRM" }));
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Save" }),
    );
    await vi.waitFor(() => {
      expect(patched).toEqual({ key: "crm", name: "CRM", url: "https://crm.example.com/hook" });
    });
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    await user.click(screen.getByRole("button", { name: "Delete CRM" }));
    await user.click(await screen.findByRole("button", { name: "Delete endpoint" }));

    // THEN
    await vi.waitFor(() => {
      expect(deleted).toBe(true);
    });
  });
});
