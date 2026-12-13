import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, page, setCsrfCookie } from "@/testing/api";
import { routerMock } from "@/testing/next-navigation-mock";
import { buildAudience } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import type { Audience } from "../api/audiences";
import { AudienceEditor } from "./audience-editor";
import { AudiencePage } from "./audience-page";
import { AudiencesPage } from "./audiences-page";

const PRO: Audience = buildAudience({
  definition: {
    all: [
      { path: "contact.attributes.plan", op: "eq", value: "pro" },
      { path: "contact.subscribed", op: "eq", value: true },
    ],
  },
});

function mockEstimate(capture?: (body: unknown) => void) {
  server.use(
    http.post(apiUrl("/api/v1/audiences/estimate"), async ({ request }) => {
      capture?.(await request.json());

      return HttpResponse.json({
        matched: 120,
        eligible: 100,
        excludedUnsubscribed: 15,
        excludedSuppressed: 5,
      });
    }),
  );
}

describe("AudiencesPage", () => {
  it("given audiences, when the page loads, then each shows a summary of its definition", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/audiences"), () =>
        HttpResponse.json(page([PRO, { ...PRO, id: "a2", name: "All", definition: {} }])),
      ),
    );

    // WHEN
    renderWithProviders(<AudiencesPage />);

    // THEN
    expect(await screen.findByText("2 conditions")).toBeInTheDocument();
    expect(screen.getByText("Everyone")).toBeInTheDocument();
  });
});

describe("AudienceEditor", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given a new audience, when building a condition, then the live estimate is shown and saving posts the definition", async () => {
    // GIVEN
    const estimates: unknown[] = [];
    mockEstimate((body) => estimates.push(body));
    let created: unknown;
    server.use(
      http.post(apiUrl("/api/v1/audiences"), async ({ request }) => {
        created = await request.json();

        return HttpResponse.json({ ...PRO, id: "a9" }, { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<AudienceEditor />);

    // WHEN
    await user.type(screen.getByLabelText("Name"), "Germany");
    await user.clear(screen.getByLabelText("Key"));
    await user.type(screen.getByLabelText("Key"), "DE");
    await user.click(screen.getByRole("button", { name: "Add condition" }));
    await user.selectOptions(screen.getByLabelText("Field"), "contact.attributes");
    await user.type(screen.getAllByLabelText("Key").at(-1)!, "country");
    await user.type(screen.getByLabelText("Value"), "DE");

    // THEN
    await vi.waitFor(
      () => {
        expect(estimates.at(-1)).toEqual({
          definition: { path: "contact.attributes.country", op: "eq", value: "DE" },
        });
      },
      { timeout: 3000 },
    );
    expect(await screen.findByText("100")).toBeInTheDocument();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Create audience" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/audiences/a9");
    });
    expect(created).toEqual({
      key: "de",
      name: "Germany",
      definition: { path: "contact.attributes.country", op: "eq", value: "DE" },
    });
  });

  it("given an incomplete condition, when saving, then the form refuses until it is fixed", async () => {
    // GIVEN
    mockEstimate();
    const { user } = renderWithProviders(<AudienceEditor />);

    // WHEN
    await user.type(screen.getByLabelText("Name"), "Broken");
    await user.click(screen.getByRole("button", { name: "Add condition" }));
    await user.selectOptions(screen.getByLabelText("Field"), "contact.attributes");
    await user.click(screen.getByRole("button", { name: "Create audience" }));

    // THEN
    expect(await screen.findByText("Fix the highlighted conditions.")).toBeInTheDocument();
    expect(screen.getByText("Fix the definition to see an estimate.")).toBeInTheDocument();
  });

  it("given a key conflict, when saving, then the server error is shown on the key field", async () => {
    // GIVEN
    mockEstimate();
    server.use(
      http.post(apiUrl("/api/v1/audiences"), () =>
        HttpResponse.json(
          apiErrorBody(409, "CONFLICT", "Conflict", [{ field: "key", message: "is already used" }]),
          { status: 409 },
        ),
      ),
    );
    const { user } = renderWithProviders(<AudienceEditor />);

    // WHEN
    await user.type(screen.getByLabelText("Name"), "Everyone");
    await user.click(screen.getByRole("button", { name: "Create audience" }));

    // THEN
    expect(await screen.findByText("Is already used.")).toBeInTheDocument();
  });

  it("given an existing audience, when deleting it, then the list opens", async () => {
    // GIVEN
    mockEstimate();
    server.use(
      http.get(apiUrl("/api/v1/audiences/a1"), () => HttpResponse.json(PRO)),
      http.get(apiUrl("/api/v1/audiences/a1/contacts"), () =>
        HttpResponse.json(page([{ id: "c1", email: "ada@example.com", status: "ACTIVE" }])),
      ),
      http.delete(apiUrl("/api/v1/audiences/a1"), () => new HttpResponse(null, { status: 204 })),
    );
    const { user } = renderWithProviders(<AudiencePage id="a1" />);
    expect(await screen.findByRole("link", { name: "ada@example.com" })).toBeInTheDocument();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Delete audience" }));
    await user.click(await screen.findByRole("button", { name: "Delete audience" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/audiences");
    });
  });

  it("given an existing audience, when saving changes, then a patch is sent", async () => {
    // GIVEN
    mockEstimate();
    let patched: unknown;
    server.use(
      http.get(apiUrl("/api/v1/audiences/a1"), () => HttpResponse.json(PRO)),
      http.get(apiUrl("/api/v1/audiences/a1/contacts"), () => HttpResponse.json(page([]))),
      http.patch(apiUrl("/api/v1/audiences/a1"), async ({ request }) => {
        patched = await request.json();

        return HttpResponse.json({ ...PRO, name: "Pro" });
      }),
    );
    const { user } = renderWithProviders(<AudiencePage id="a1" />);
    const name = await screen.findByLabelText("Name");
    await vi.waitFor(() => {
      expect(name).toBeEnabled();
    });

    // WHEN
    await user.clear(name);
    await user.type(name, "Pro");
    await user.click(screen.getByRole("button", { name: "Save audience" }));

    // THEN
    await vi.waitFor(() => {
      expect(patched).toEqual({
        key: "pro",
        name: "Pro",
        description: "Paying users",
        definition: PRO.definition,
      });
    });
  });
});

describe("audience archiving", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given the archived toggle, when enabled, then archived audiences are requested", async () => {
    // GIVEN
    const flags: (string | null)[] = [];
    server.use(
      http.get(apiUrl("/api/v1/audiences"), ({ request }) => {
        flags.push(new URL(request.url).searchParams.get("includeArchived"));

        return HttpResponse.json(page([{ ...PRO, archivedAt: "2026-11-03T00:00:00Z" }]));
      }),
    );
    const { user } = renderWithProviders(<AudiencesPage />);
    await screen.findByText("Pro customers");

    // WHEN
    await user.click(screen.getByRole("switch"));

    // THEN
    await vi.waitFor(() => {
      expect(flags.at(-1)).toBe("true");
    });
    expect(await screen.findByText("pro · Archived")).toBeInTheDocument();
  });

  it("given an audience, when archiving it, then archived is patched", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.post(apiUrl("/api/v1/audiences/estimate"), () =>
        HttpResponse.json({
          matched: 1,
          eligible: 1,
          excludedUnsubscribed: 0,
          excludedSuppressed: 0,
        }),
      ),
      http.get(apiUrl("/api/v1/audiences/a1"), () => HttpResponse.json(PRO)),
      http.get(apiUrl("/api/v1/audiences/a1/contacts"), () =>
        HttpResponse.json(page([{ id: "c1", email: "ada@example.com", externalId: "user-42" }])),
      ),
      http.patch(apiUrl("/api/v1/audiences/a1"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ ...PRO, archivedAt: "2026-11-03T00:00:00Z" });
      }),
    );
    const { user } = renderWithProviders(<AudiencePage id="a1" />);
    await vi.waitFor(() => {
      expect(screen.getByText("user-42")).toBeInTheDocument();
    });

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Archive" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({ archived: true });
    });
    expect(
      await screen.findByRole("heading", { name: "Pro customers (archived)" }),
    ).toBeInTheDocument();
  });
});
