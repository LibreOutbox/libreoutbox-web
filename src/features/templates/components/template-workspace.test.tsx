import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, page, setCsrfCookie } from "@/testing/api";
import { buildContact, buildPartial, buildTemplate } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { TemplateWorkspacePage } from "./template-workspace-page";

/** The preview renders after the autosave debounce; allow for slow (coverage, CI) runs. */
function findPreview() {
  return screen.findByTitle("Rendered email preview", undefined, { timeout: 5000 });
}

type Calls = { patches: unknown[]; previews: unknown[]; contexts: unknown[] };

const LAYOUT = buildPartial({
  id: "p2",
  key: "layout",
  name: "Main layout",
  content: "<html><body>{{> @partial-block}}</body></html>",
});

function mockWorkspace(template = buildTemplate()) {
  const calls: Calls = { patches: [], previews: [], contexts: [] };
  let current = template;

  server.use(
    http.get(apiUrl("/api/v1/templates/t1"), () => HttpResponse.json(current)),
    http.get(apiUrl("/api/v1/partials"), () => HttpResponse.json(page([buildPartial(), LAYOUT]))),
    http.put(apiUrl("/api/v1/templates/t1/preview-context"), async ({ request }) => {
      const body = (await request.json()) as { contactId?: string; data?: object };
      calls.contexts.push(body);

      return HttpResponse.json({
        templateId: "t1",
        contactId: body.contactId,
        data: body.data ?? {},
        updatedAt: "2026-11-02T00:00:00Z",
      });
    }),
    http.get(apiUrl("/api/v1/templates"), () => HttpResponse.json(page([current]))),
    http.patch(apiUrl("/api/v1/templates/t1"), async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      calls.patches.push(body);
      current = {
        ...current,
        ...body,
        updatedAt: `2026-11-02T00:00:0${String(calls.patches.length)}Z`,
      };

      return HttpResponse.json(current);
    }),
    http.post(apiUrl("/api/v1/templates/t1/preview"), async ({ request }) => {
      calls.previews.push(await request.json());

      return HttpResponse.json({
        subject: "Rendered subject",
        html: "<p>Hi Ada</p>",
        text: "Hi Ada",
      });
    }),
  );

  return calls;
}

describe("TemplateWorkspace", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given a template without stored preview data, when it loads, then the draft renders with the sample contact and sample data", async () => {
    // GIVEN
    const calls = mockWorkspace(buildTemplate({ variables: ["data.order.id"] }));

    // WHEN
    renderWithProviders(<TemplateWorkspacePage id="t1" />);

    // THEN
    const frame = await findPreview();
    expect(frame).toHaveAttribute("sandbox", "");
    expect(frame.getAttribute("srcdoc")).toContain("<p>Hi Ada</p>");
    expect(screen.getByText("Rendered subject")).toBeInTheDocument();
    expect(calls.previews[0]).toMatchObject({
      contact: { email: "ada@example.com" },
      data: { order: { id: "Sample id" } },
    });
    expect(calls.contexts).toEqual([]);
  });

  it("given an edit, when the user pauses typing, then only the changed field is saved and the preview refreshes", async () => {
    // GIVEN
    const calls = mockWorkspace();
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("tab", { name: "Subject" }));
    const subject = screen.getByRole("textbox", { name: "Subject" });
    await user.clear(subject);
    await user.type(subject, "Hello");

    // THEN
    expect(await screen.findByText("Draft saved")).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(calls.patches.at(-1)).toEqual({ subject: "Hello" });
    });
    await vi.waitFor(() => {
      expect(calls.previews.length).toBeGreaterThan(1);
    });
  });

  it("given a template error, when saving, then the problems are listed with their location and partial link", async () => {
    // GIVEN
    mockWorkspace();
    server.use(
      http.patch(apiUrl("/api/v1/templates/t1"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            {
              field: "subject",
              code: "TEMPLATE_SYNTAX_ERROR",
              message: "Parse error",
              line: 1,
              column: 4,
            },
            {
              field: "html",
              code: "TEMPLATE_UNKNOWN_HELPER",
              message: "Unknown helper",
              line: 2,
              column: 1,
              partial: "footer",
            },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("tab", { name: "Subject" }));
    await user.type(screen.getByRole("textbox", { name: "Subject" }), "{{");

    // THEN
    const list = await screen.findByRole("list", {
      name: "The draft has problems and was not saved",
    });
    expect(within(list).getByText(/Subject, line 1, column 4/)).toBeInTheDocument();
    expect(within(list).getByRole("link", { name: "Open partial" })).toHaveAttribute(
      "href",
      "/templates/partials/p1",
    );
    expect(screen.getByText("Not saved: 2 problems")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled();
  });

  it("given the renderer is unavailable, when saving, then the user is told and can retry", async () => {
    // GIVEN
    mockWorkspace();
    server.use(
      http.patch(apiUrl("/api/v1/templates/t1"), () =>
        HttpResponse.json(apiErrorBody(503, "SERVICE_UNAVAILABLE", "Down"), { status: 503 }),
      ),
    );
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("tab", { name: "Subject" }));
    await user.type(screen.getByRole("textbox", { name: "Subject" }), "!");

    // THEN
    expect(await screen.findByText("The template renderer is unavailable")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("given a concurrent edit, when saving, then the user can reload the latest version", async () => {
    // GIVEN
    mockWorkspace();
    server.use(
      http.patch(apiUrl("/api/v1/templates/t1"), () =>
        HttpResponse.json(apiErrorBody(409, "CONFLICT", "Changed"), { status: 409 }),
      ),
    );
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("tab", { name: "Subject" }));
    await user.type(screen.getByRole("textbox", { name: "Subject" }), "!");
    await user.click(await screen.findByRole("button", { name: "Discard mine and reload" }));

    // THEN
    await vi.waitFor(() => {
      expect(screen.getByRole("textbox", { name: "Subject" })).toHaveValue(buildTemplate().subject);
    });
  });

  it("given a saved draft, when publishing, then the confirmation explains pinning and the revision is published", async () => {
    // GIVEN
    mockWorkspace(buildTemplate({ partials: ["footer"] }));
    let published = false;
    server.use(
      http.post(apiUrl("/api/v1/templates/t1/publish"), () => {
        published = true;

        return HttpResponse.json(
          buildTemplate({ publishedRevision: 1, hasUnpublishedChanges: false }),
        );
      }),
    );
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Publish" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText(/are pinned/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Publish" }));

    // THEN
    expect(await screen.findByText("Published v1")).toBeInTheDocument();
    expect(published).toBe(true);
  });

  it("given a render problem in the preview, when previewing, then the missing variable is reported", async () => {
    // GIVEN
    mockWorkspace();
    server.use(
      http.post(apiUrl("/api/v1/templates/t1/preview"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            {
              field: "template",
              code: "RENDER_MISSING_VARIABLE",
              message: "data.order is missing",
            },
          ]),
          { status: 400 },
        ),
      ),
    );

    // WHEN
    renderWithProviders(<TemplateWorkspacePage id="t1" />);

    // THEN
    expect(await screen.findByText("The preview could not be rendered")).toBeInTheDocument();
    expect(screen.getByText(/data.order is missing/)).toBeInTheDocument();
  });

  it("given the plain-text and mobile toggles, when switching, then the text and a narrow frame are shown", async () => {
    // GIVEN
    mockWorkspace();
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("radio", { name: "Mobile width" }));
    const width = screen.getByTitle("Rendered email preview").style.width;
    await user.click(screen.getByRole("radio", { name: "Text" }));

    // THEN
    expect(width).toBe("375px");
    expect(await screen.findByText("Hi Ada")).toBeInTheDocument();
  });

  it("given an invalid edit, when the saved text is typed back, then the draft shows as saved", async () => {
    // GIVEN
    mockWorkspace();
    server.use(
      http.patch(apiUrl("/api/v1/templates/t1"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            { field: "subject", code: "TEMPLATE_SYNTAX_ERROR", message: "Parse error" },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();
    await user.click(screen.getByRole("tab", { name: "Subject" }));
    const subject = screen.getByRole("textbox", { name: "Subject" });
    await user.type(subject, "!!");
    await screen.findByText("Not saved: 1 problem");

    // WHEN
    await user.type(subject, "{Backspace}{Backspace}");

    // THEN
    expect(await screen.findByText("Draft saved")).toBeInTheDocument();
  });

  it("given a stored preview context, when the template is reopened, then its contact and data are restored and used", async () => {
    // GIVEN
    const calls = mockWorkspace();
    server.use(
      http.get(apiUrl("/api/v1/templates/t1/preview-context"), () =>
        HttpResponse.json({
          templateId: "t1",
          contactId: "c1",
          data: { orderId: "A-17" },
          updatedAt: "2026-11-02T00:00:00Z",
        }),
      ),
    );

    // WHEN
    renderWithProviders(<TemplateWorkspacePage id="t1" />);

    // THEN
    await findPreview();
    expect(calls.previews[0]).toEqual({ contactId: "c1", data: { orderId: "A-17" } });
    expect(await screen.findByRole("combobox", { name: "Contact" })).toHaveTextContent(
      "ada@example.com",
    );
    expect(screen.getByRole("textbox", { name: "Preview data JSON" })).toHaveTextContent(
      '"orderId": "A-17"',
    );
  });

  it("given a contact is chosen, when the change settles, then the preview renders for it and the context is saved", async () => {
    // GIVEN
    const calls = mockWorkspace();
    server.use(
      http.get(apiUrl("/api/v1/contacts"), () =>
        HttpResponse.json(page([buildContact({ id: "c7", email: "grace@example.com" })])),
      ),
    );
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("combobox", { name: "Contact" }));
    await user.type(await screen.findByRole("combobox", { name: "Search contacts" }), "grace");
    await user.click(await screen.findByRole("option", { name: /grace@example.com/ }));

    // THEN
    await vi.waitFor(
      () => {
        expect(calls.contexts.at(-1)).toEqual({ contactId: "c7", data: {} });
      },
      { timeout: 4000 },
    );
    expect(calls.previews.at(-1)).toEqual({ contactId: "c7", data: {} });
    expect(await screen.findByText("Saved")).toBeInTheDocument();
  });

  it("given invalid preview data, when editing it, then the problem is shown and nothing is saved", async () => {
    // GIVEN
    const calls = mockWorkspace();
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();
    const editor = screen.getByRole("textbox", { name: "Preview data JSON" });

    // WHEN
    await user.click(editor);
    await user.keyboard("{Control>}a{/Control}x");

    // THEN
    expect(await screen.findByText(/Not valid JSON/)).toBeInTheDocument();
    expect(calls.contexts).toEqual([]);
  });

  it("given the variables menu, when choosing a contact variable, then it is inserted into the HTML", async () => {
    // GIVEN
    mockWorkspace(buildTemplate({ html: "" }));
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Variable" }));
    await user.click(await screen.findByRole("option", { name: /contact\.email/ }));

    // THEN
    await vi.waitFor(() => {
      expect(screen.getByRole("textbox", { name: "HTML body" })).toHaveTextContent(
        "{{contact.email}}",
      );
    });
  });

  it("given the helpers menu, when choosing a block helper, then open and close tags are inserted", async () => {
    // GIVEN
    mockWorkspace(buildTemplate({ html: "" }));
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Helper" }));
    await user.click(await screen.findByRole("option", { name: /^each/ }));

    // THEN
    await vi.waitFor(() => {
      expect(screen.getByRole("textbox", { name: "HTML body" })).toHaveTextContent(
        "{{#each list as |item|}}{{/each}}",
      );
    });
  });

  it("given the layouts menu, when choosing a layout, then it is inserted as a block, not as a partial", async () => {
    // GIVEN
    mockWorkspace(buildTemplate({ html: "" }));
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Layout" }));
    await user.click(await screen.findByRole("option", { name: /Main layout/ }));

    // THEN
    await vi.waitFor(() => {
      expect(screen.getByRole("textbox", { name: "HTML body" })).toHaveTextContent(
        "{{#> layout}}{{/layout}}",
      );
    });
  });

  it("given the subject tab, when inserting a variable, then it goes into the subject at the cursor", async () => {
    // GIVEN
    mockWorkspace(buildTemplate({ subject: "Hi " }));
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();
    await user.click(screen.getByRole("tab", { name: "Subject" }));
    await user.click(screen.getByRole("textbox", { name: "Subject" }));

    // WHEN
    await user.click(screen.getByRole("button", { name: "Variable" }));
    await user.click(await screen.findByRole("option", { name: /workspace\.name/ }));

    // THEN
    await vi.waitFor(() => {
      expect(screen.getByRole("textbox", { name: "Subject" })).toHaveValue("Hi {{workspace.name}}");
    });
  });

  it("given more revisions than one page, when paging, then the next page is loaded", async () => {
    // GIVEN
    mockWorkspace();
    const requested: string[] = [];
    server.use(
      http.get(apiUrl("/api/v1/templates/t1/revisions"), ({ request }) => {
        const pageNumber = Number(new URL(request.url).searchParams.get("page"));
        requested.push(String(pageNumber));
        const revision = pageNumber === 0 ? 21 : 1;

        return HttpResponse.json(
          page(
            [
              {
                id: `r${String(revision)}`,
                revision,
                publishedAt: "2026-11-02T00:00:00Z",
                pinnedPartials: [],
              },
            ],
            { number: pageNumber, size: 20, totalElements: 21, hasNext: pageNumber === 0 },
          ),
        );
      }),
    );
    const { user } = renderWithProviders(<TemplateWorkspacePage id="t1" />);
    await findPreview();

    // WHEN
    await user.click(screen.getByRole("button", { name: "More actions" }));
    await user.click(await screen.findByRole("menuitem", { name: "Revision history" }));
    await screen.findByText("Revision 21");
    await user.click(screen.getByRole("button", { name: /Next/ }));

    // THEN
    expect(await screen.findByText("Revision 1")).toBeInTheDocument();
    expect(requested).toEqual(["0", "1"]);
  });
});
