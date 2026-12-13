import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, page, setCsrfCookie } from "@/testing/api";
import { buildPartial, buildTemplate } from "@/testing/fixtures";
import { routerMock } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { PartialEditorPage } from "./partial-editor-page";

const USED = buildPartial({
  usedBy: [
    { kind: "TEMPLATE", id: "t1", key: "welcome" },
    { kind: "TEMPLATE", id: "t2", key: "receipt" },
    { kind: "PARTIAL", id: "p9", key: "layouts/main" },
  ],
});

function mockPartial(partial = USED) {
  server.use(
    http.get(apiUrl("/api/v1/partials/p1"), () => HttpResponse.json(partial)),
    http.get(apiUrl("/api/v1/partials"), () => HttpResponse.json(page([partial]))),
  );
}

describe("PartialEditor", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given a partial used by templates, when republishing them, then each template is published and the results are listed", async () => {
    // GIVEN
    mockPartial();
    const published: string[] = [];
    server.use(
      http.post(apiUrl("/api/v1/templates/:id/publish"), ({ params }) => {
        const id = String(params.id);
        published.push(id);

        return id === "t2"
          ? HttpResponse.json(apiErrorBody(400, "VALIDATION_FAILED", "Receipt has problems"), {
              status: 400,
            })
          : HttpResponse.json(buildTemplate({ publishedRevision: 4 }));
      }),
      http.get(apiUrl("/api/v1/templates"), () => HttpResponse.json(page([]))),
    );
    const { user } = renderWithProviders(<PartialEditorPage id="p1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Republish 2 templates" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Republish" }));

    // THEN
    expect(await within(dialog).findByText("Revision 4")).toBeInTheDocument();
    expect(await within(dialog).findByText("Receipt has problems")).toBeInTheDocument();
    expect(published).toEqual(["t1", "t2"]);
  });

  it("given a partial in use, when deleting it, then the conflict is explained", async () => {
    // GIVEN
    mockPartial();
    server.use(
      http.delete(apiUrl("/api/v1/partials/p1"), () =>
        HttpResponse.json(
          apiErrorBody(409, "CONFLICT", "In use", [
            { field: "key", code: "PARTIAL_IN_USE", message: "Used by welcome" },
          ]),
          { status: 409 },
        ),
      ),
    );
    const { user } = renderWithProviders(<PartialEditorPage id="p1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "More actions" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete partial" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Delete partial",
      }),
    );

    // THEN
    expect(
      await screen.findByText(/still used by templates or other partials/),
    ).toBeInTheDocument();
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it("given an unused partial, when deleting it, then the list opens", async () => {
    // GIVEN
    mockPartial(buildPartial());
    server.use(
      http.delete(apiUrl("/api/v1/partials/p1"), () => new HttpResponse(null, { status: 204 })),
    );
    const { user } = renderWithProviders(<PartialEditorPage id="p1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "More actions" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete partial" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Delete partial",
      }),
    );

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/templates?tab=partials");
    });
  });

  it("given a changed description, when saving, then a new revision is saved", async () => {
    // GIVEN
    mockPartial(buildPartial());
    let body: unknown;
    server.use(
      http.patch(apiUrl("/api/v1/partials/p1"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(buildPartial({ revision: 2, description: "Footer" }));
      }),
    );
    const { user } = renderWithProviders(<PartialEditorPage id="p1" />);

    // WHEN
    await user.type(await screen.findByLabelText("Description"), "Footer");
    await user.click(screen.getByRole("button", { name: "Save revision" }));

    // THEN
    expect(await screen.findByText("Saved revision 2")).toBeInTheDocument();
    expect(body).toEqual({ description: "Footer" });
  });

  it("given a new name, when saving, then only the trimmed name is sent and the key stays", async () => {
    // GIVEN
    mockPartial(buildPartial());
    let body: unknown;
    server.use(
      http.patch(apiUrl("/api/v1/partials/p1"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(buildPartial({ name: "Shared footer" }));
      }),
    );
    const { user } = renderWithProviders(<PartialEditorPage id="p1" />);
    const name = await screen.findByLabelText("Name");
    // The field stays read-only until the permissions have loaded.
    await waitFor(() => {
      expect(name).not.toHaveAttribute("readonly");
    });
    await user.clear(name);
    await user.paste(" Shared footer ");

    // WHEN
    await user.click(screen.getByRole("button", { name: "Save revision" }));

    // THEN
    expect(await screen.findByText("Saved revision 1")).toBeInTheDocument();
    expect(body).toEqual({ name: "Shared footer" });
    expect(screen.getAllByText("footer").length).toBeGreaterThan(0);
  });

  it("given a blank name, when saving, then nothing is sent and the name is marked invalid", async () => {
    // GIVEN
    mockPartial(buildPartial());
    let patched = false;
    server.use(
      http.patch(apiUrl("/api/v1/partials/p1"), () => {
        patched = true;

        return HttpResponse.json(buildPartial());
      }),
    );
    const { user } = renderWithProviders(<PartialEditorPage id="p1" />);
    const name = await screen.findByLabelText("Name");
    // The field stays read-only until the permissions have loaded.
    await waitFor(() => {
      expect(name).not.toHaveAttribute("readonly");
    });
    await user.clear(name);
    await user.paste("   ");

    // WHEN
    await user.click(screen.getByRole("button", { name: "Save revision" }));

    // THEN
    expect(await screen.findByText("Name is required.")).toBeInTheDocument();
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(patched).toBe(false);
  });

  it("given a name the server rejects, when saving, then the error is shown on the name", async () => {
    // GIVEN
    mockPartial(buildPartial());
    server.use(
      http.patch(apiUrl("/api/v1/partials/p1"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            { field: "name", code: "Size", message: "size must be between 1 and 100" },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = renderWithProviders(<PartialEditorPage id="p1" />);

    const name = await screen.findByLabelText("Name");
    await waitFor(() => {
      expect(name).not.toHaveAttribute("readonly");
    });

    // WHEN
    await user.type(name, "!");
    await user.click(screen.getByRole("button", { name: "Save revision" }));

    // THEN
    expect(await screen.findByText(/size must be between 1 and 100/)).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
  });

  it("given invalid content, when saving, then the problems are listed", async () => {
    // GIVEN
    mockPartial(buildPartial());
    server.use(
      http.patch(apiUrl("/api/v1/partials/p1"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            {
              field: "content",
              code: "TEMPLATE_UNESCAPED_OUTPUT",
              message: "Triple-stash is not allowed",
              line: 1,
              column: 3,
            },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = renderWithProviders(<PartialEditorPage id="p1" />);

    // WHEN
    await user.type(await screen.findByLabelText("Description"), "x");
    await user.click(screen.getByRole("button", { name: "Save revision" }));

    // THEN
    expect(await screen.findByText(/Triple-stash is not allowed/)).toBeInTheDocument();
  });

  it("given a partial used by templates, when it loads, then it is previewed in the first template with that template's preview data", async () => {
    // GIVEN
    mockPartial();
    const previews: unknown[] = [];
    server.use(
      http.get(apiUrl("/api/v1/templates/t1/preview-context"), () =>
        HttpResponse.json({ templateId: "t1", contactId: "c1", data: { orderId: "A-17" } }),
      ),
      http.post(apiUrl("/api/v1/templates/t1/preview"), async ({ request }) => {
        previews.push(await request.json());

        return HttpResponse.json({ subject: "Welcome", html: "<p>Footer</p>", text: null });
      }),
    );

    // WHEN
    renderWithProviders(<PartialEditorPage id="p1" />);

    // THEN
    const frame = await screen.findByTitle("Rendered email preview");
    expect(frame.getAttribute("srcdoc")).toContain("Footer");
    expect(previews[0]).toEqual({ contactId: "c1", data: { orderId: "A-17" } });
    expect(screen.getByRole("combobox", { name: "Preview in template" })).toHaveValue("t1");
  });

  it("given an unused partial, when it loads, then the preview explains how to see it", async () => {
    // GIVEN
    mockPartial(buildPartial());

    // WHEN
    renderWithProviders(<PartialEditorPage id="p1" />);

    // THEN
    expect(await screen.findByText(/in a template to preview it here/)).toBeInTheDocument();
  });

  it("given the partials menu, when choosing the content slot, then the layout placeholder is inserted", async () => {
    // GIVEN
    mockPartial(buildPartial({ content: "" }));
    const { user } = renderWithProviders(<PartialEditorPage id="p1" />);
    await screen.findByRole("textbox", { name: "Partial content" });

    // WHEN
    await user.click(screen.getByRole("button", { name: "Partial" }));
    await user.click(await screen.findByRole("option", { name: /@partial-block/ }));

    // THEN
    await vi.waitFor(() => {
      expect(screen.getByRole("textbox", { name: "Partial content" })).toHaveTextContent(
        "{{> @partial-block}}",
      );
    });
    expect(await screen.findByText(/unsaved changes/)).toBeInTheDocument();
  });
});
