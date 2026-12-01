import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, page, setCsrfCookie } from "@/testing/api";
import { buildPartial, buildTemplate } from "@/testing/fixtures";
import { routerMock, setTestLocation } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { TemplatesPage } from "./templates-page";

describe("TemplatesPage", () => {
  it("given templates, when the page loads, then name, key and publish status are shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/templates"), () =>
        HttpResponse.json(
          page([buildTemplate({ publishedRevision: 2, hasUnpublishedChanges: true })]),
        ),
      ),
    );

    // WHEN
    renderWithProviders(<TemplatesPage />);

    // THEN
    expect(await screen.findByRole("link", { name: "Welcome" })).toHaveAttribute(
      "href",
      "/templates/t1",
    );
    expect(screen.getByText("v2 · unpublished changes")).toBeInTheDocument();
  });

  it("given the new template dialog, when typing a name, then a key is suggested and a starter template is created", async () => {
    // GIVEN
    setCsrfCookie();
    let body: Record<string, unknown> = {};
    server.use(
      http.get(apiUrl("/api/v1/templates"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/templates"), async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;

        return HttpResponse.json(buildTemplate({ id: "t9" }), { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<TemplatesPage />);

    // WHEN
    await user.click(
      (await screen.findAllByRole("button", { name: /^(New|Create your first) template/ }))[0]!,
    );
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Name"), "Monthly News");
    await user.selectOptions(within(dialog).getByLabelText("Category"), "MARKETING");
    await user.click(within(dialog).getByRole("button", { name: "Create and edit" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/templates/t9");
    });
    expect(body).toMatchObject({
      key: "monthly-news",
      name: "Monthly News",
      category: "MARKETING",
    });
    expect(String(body.html)).toContain("{{unsubscribeUrl}}");
  });

  it("given the partials tab, when it loads, then partials and layouts are listed", async () => {
    // GIVEN
    setTestLocation("/templates?tab=partials");
    server.use(
      http.get(apiUrl("/api/v1/partials"), () =>
        HttpResponse.json(
          page([
            buildPartial(),
            buildPartial({
              id: "p2",
              key: "layouts/main",
              name: "Main layout",
              content: "<div>{{> @partial-block}}</div>",
            }),
          ]),
        ),
      ),
    );

    // WHEN
    renderWithProviders(<TemplatesPage />);

    // THEN
    expect(await screen.findByRole("link", { name: "Footer" })).toHaveAttribute(
      "href",
      "/templates/partials/p1",
    );
    expect(screen.getByText("footer")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Main layout" })).toBeInTheDocument();
    expect(screen.getByText("layouts/main")).toBeInTheDocument();
    expect(screen.getByText("Layout")).toBeInTheDocument();
  });

  it("given no partials, when creating a layout, then the key is derived from the name and the starter layout is posted", async () => {
    // GIVEN
    setCsrfCookie();
    setTestLocation("/templates?tab=partials");
    let body: Record<string, unknown> = {};
    server.use(
      http.get(apiUrl("/api/v1/partials"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/partials"), async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;

        return HttpResponse.json(buildPartial({ id: "p5" }), { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<TemplatesPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Create a partial or layout" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Name"), "Main layout");
    await user.selectOptions(within(dialog).getByLabelText("Type"), "LAYOUT");
    await user.click(within(dialog).getByRole("button", { name: "Create and edit" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/templates/partials/p5");
    });
    expect(body.name).toBe("Main layout");
    expect(body.key).toBe("main-layout");
    expect(String(body.content)).toContain("{{> @partial-block}}");
  });

  it("given an edited key, when creating a partial, then the typed key is kept", async () => {
    // GIVEN
    setCsrfCookie();
    setTestLocation("/templates?tab=partials");
    let body: Record<string, unknown> = {};
    server.use(
      http.get(apiUrl("/api/v1/partials"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/partials"), async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;

        return HttpResponse.json(buildPartial({ id: "p6" }), { status: 201 });
      }),
      http.get(apiUrl("/api/v1/templates"), () => HttpResponse.json(page([]))),
    );
    const { user } = renderWithProviders(<TemplatesPage />);
    await user.click(await screen.findByRole("button", { name: "Create a partial or layout" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Key"), "layouts/footer");

    // WHEN
    await user.type(within(dialog).getByLabelText("Name"), "Shared footer");
    await user.click(within(dialog).getByRole("button", { name: "Create and edit" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/templates/partials/p6");
    });
    expect(body).toMatchObject({ key: "layouts/footer", name: "Shared footer" });
  });

  it("given a taken key, when creating a partial, then the server error is shown on the key", async () => {
    // GIVEN
    setCsrfCookie();
    setTestLocation("/templates?tab=partials");
    server.use(
      http.get(apiUrl("/api/v1/partials"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/partials"), () =>
        HttpResponse.json(
          apiErrorBody(409, "CONFLICT", "A partial with this key already exists.", [
            { field: "key", code: "DUPLICATE", message: "is already used" },
          ]),
          { status: 409 },
        ),
      ),
      http.get(apiUrl("/api/v1/templates"), () => HttpResponse.json(page([]))),
    );
    const { user } = renderWithProviders(<TemplatesPage />);
    await user.click(await screen.findByRole("button", { name: "Create a partial or layout" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Name"), "Footer");

    // WHEN
    await user.click(within(dialog).getByRole("button", { name: "Create and edit" }));

    // THEN
    expect(await within(dialog).findByText(/already used/)).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Key")).toHaveAttribute("aria-invalid", "true");
  });
});
