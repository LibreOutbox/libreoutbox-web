import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, page } from "@/testing/api";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { DashboardPage } from "./dashboard-page";

const STATS = {
  totals: { sent: 1000, delivered: 980, opened: 490, clicked: 98, bounced: 12, failed: 8 },
  contacts: 2500,
  activeSequences: 3,
  series: [
    { date: "2026-11-27", sent: 500, opened: 250, clicked: 50 },
    { date: "2026-11-28", sent: 500, opened: 240, clicked: 48 },
  ],
};

function mockLists(
  options: {
    providers?: number;
    message?: boolean;
    published?: boolean;
    sequences?: number;
  } = {},
) {
  server.use(
    http.get(apiUrl("/api/v1/providers"), () =>
      HttpResponse.json(
        page(
          Array.from({ length: options.providers ?? 0 }, (_, index) => ({
            id: `c${String(index)}`,
          })),
        ),
      ),
    ),
    http.get(apiUrl("/api/v1/templates"), () =>
      HttpResponse.json(
        page(options.published ? [{ id: "t1", publishedRevision: 1 }] : [{ id: "t1" }]),
      ),
    ),
    http.get(apiUrl("/api/v1/messages"), () =>
      HttpResponse.json(
        page(
          options.message
            ? [
                {
                  id: "m1",
                  status: "SENT",
                  recipient: "ada@example.com",
                  subject: "Welcome!",
                  createdAt: "2026-11-28T09:00:00Z",
                },
              ]
            : [],
        ),
      ),
    ),
    http.get(apiUrl("/api/v1/sequences"), () =>
      HttpResponse.json(
        page(
          Array.from({ length: options.sequences ?? 0 }, (_, index) => ({
            id: `w${String(index)}`,
          })),
        ),
      ),
    ),
  );
}

describe("DashboardPage", () => {
  it("given stats and a fresh workspace, when the dashboard loads, then totals, rates and the checklist are shown", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/stats/overview"), () => HttpResponse.json(STATS)));
    mockLists({ providers: 1 });

    // WHEN
    renderWithProviders(<DashboardPage />);

    // THEN
    expect(await screen.findByText("1,000")).toBeInTheDocument();
    expect(screen.getByText("50% open rate")).toBeInTheDocument();
    expect(screen.getByText("3 active sequences")).toBeInTheDocument();
    expect(await screen.findByText("1 of 4 done")).toBeInTheDocument();
    expect(screen.getByText("No emails sent yet.")).toBeInTheDocument();
  });

  it("given everything is set up, when the dashboard loads, then the checklist is hidden and recent emails are listed", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/stats/overview"), () => HttpResponse.json(STATS)));
    mockLists({ providers: 1, message: true, published: true, sequences: 1 });

    // WHEN
    renderWithProviders(<DashboardPage />);

    // THEN
    expect(await screen.findByRole("link", { name: /Welcome!/ })).toHaveAttribute(
      "href",
      "/messages/m1",
    );
    expect(screen.queryByText("Get started")).not.toBeInTheDocument();
  });

  it("given a different period, when selecting it, then stats are requested for that many days", async () => {
    // GIVEN
    const periods: (string | null)[] = [];
    server.use(
      http.get(apiUrl("/api/v1/stats/overview"), ({ request }) => {
        periods.push(new URL(request.url).searchParams.get("days"));

        return HttpResponse.json(STATS);
      }),
    );
    mockLists();
    const { user } = renderWithProviders(<DashboardPage />);

    // WHEN
    await user.selectOptions(screen.getByLabelText("Period"), "7");

    // THEN
    await vi.waitFor(() => {
      expect(periods.at(-1)).toBe("7");
    });
  });

  it("given the stats endpoint fails, when the dashboard loads, then an error with retry is shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/stats/overview"), () =>
        HttpResponse.json(apiErrorBody(500, "INTERNAL_ERROR", "Stats unavailable"), {
          status: 500,
        }),
      ),
    );
    mockLists();

    // WHEN
    renderWithProviders(<DashboardPage />);

    // THEN
    expect(await screen.findByText("Stats unavailable")).toBeInTheDocument();
  });
});
