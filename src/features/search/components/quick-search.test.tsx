import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl } from "@/testing/api";
import { routerMock } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { QuickSearch } from "./quick-search";

const HITS = [
  { type: "CONTACT", id: "c1", label: "ada@example.com", secondaryLabel: "user-42" },
  { type: "MESSAGE", id: "m1", label: "Welcome!", secondaryLabel: "SENT" },
  { type: "WEBHOOK", id: "w1", label: "CRM", secondaryLabel: "crm" },
];

function captureSearches(hits: unknown[] = HITS) {
  const queries: string[] = [];
  server.use(
    http.get(apiUrl("/api/v1/search"), ({ request }) => {
      const url = new URL(request.url);
      queries.push(url.search);

      return HttpResponse.json({ query: url.searchParams.get("q"), kind: "TEXT", hits });
    }),
  );

  return queries;
}

describe("QuickSearch", () => {
  it("given the keyboard shortcut, when typing a query, then one debounced request runs and hits are grouped by type", async () => {
    // GIVEN
    const queries = captureSearches();
    const { user } = renderWithProviders(<QuickSearch />);

    // WHEN
    await user.keyboard("{Control>}k{/Control}");
    await user.type(await screen.findByRole("combobox", { name: "Search" }), "ada");

    // THEN
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("ada@example.com")).toBeInTheDocument();
    expect(within(dialog).getByText("Contacts")).toBeInTheDocument();
    expect(within(dialog).getByText("Messages")).toBeInTheDocument();
    expect(within(dialog).getByText("Webhook endpoints")).toBeInTheDocument();
    expect(queries).toEqual(["?q=ada&limit=5"]);
  });

  it("given hits, when choosing one, then it opens and the dialog closes", async () => {
    // GIVEN
    captureSearches();
    const { user } = renderWithProviders(<QuickSearch />);
    await user.click(screen.getByRole("button", { name: /Search/ }));
    await user.type(await screen.findByRole("combobox", { name: "Search" }), "welcome");

    // WHEN
    await user.click(await screen.findByRole("option", { name: /Welcome!/ }));

    // THEN
    expect(routerMock.push).toHaveBeenCalledWith("/messages/m1");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("given an empty dialog, when opened, then it explains what can be searched without requesting", async () => {
    // GIVEN
    const queries = captureSearches();
    const { user } = renderWithProviders(<QuickSearch />);

    // WHEN
    await user.click(screen.getByRole("button", { name: /Search/ }));

    // THEN
    expect(await screen.findByText(/by ID, email, key or name/)).toBeInTheDocument();
    expect(queries).toEqual([]);
  });

  it("given no hits, when searching, then it says so", async () => {
    // GIVEN
    captureSearches([]);
    const { user } = renderWithProviders(<QuickSearch />);
    await user.keyboard("{Meta>}k{/Meta}");

    // WHEN
    await user.type(await screen.findByRole("combobox", { name: "Search" }), "nobody");

    // THEN
    expect(await screen.findByText("No results for “nobody”.")).toBeInTheDocument();
  });

  it("given a failing search, when searching, then the error is shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/search"), () =>
        HttpResponse.json(apiErrorBody(500, "INTERNAL_ERROR", "Search failed."), { status: 500 }),
      ),
    );
    const { user } = renderWithProviders(<QuickSearch />);
    await user.keyboard("{Control>}k{/Control}");

    // WHEN
    await user.type(await screen.findByRole("combobox", { name: "Search" }), "ada");

    // THEN
    expect(await screen.findByText("Search failed.")).toBeInTheDocument();
  });
});
