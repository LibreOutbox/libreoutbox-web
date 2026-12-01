import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, page, setCsrfCookie } from "@/testing/api";
import { routerMock } from "@/testing/next-navigation-mock";
import { buildCampaign, buildCampaignReport } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import type { Campaign } from "../api/campaigns";
import { CampaignDetail } from "./campaign-detail";
import { CampaignsPage } from "./campaigns-page";
import { NewCampaignPage } from "./new-campaign-page";

const DRAFT: Campaign = buildCampaign();

const REPORT = buildCampaignReport();

function mockLookups() {
  server.use(
    http.get(apiUrl("/api/v1/templates"), () =>
      HttpResponse.json(
        page([
          {
            id: "t1",
            key: "news",
            name: "Newsletter",
            category: "MARKETING",
            publishedRevision: 1,
            hasUnpublishedChanges: false,
          },
        ]),
      ),
    ),
    http.get(apiUrl("/api/v1/audiences"), () =>
      HttpResponse.json(page([{ id: "a1", key: "all", name: "Everyone", definition: {} }])),
    ),
    http.get(apiUrl("/api/v1/providers"), () => HttpResponse.json(page([]))),
    http.get(apiUrl("/api/v1/audiences/a1"), () =>
      HttpResponse.json({
        id: "a1",
        key: "all",
        name: "Everyone",
        description: null,
        definition: {},
        createdAt: "",
        updatedAt: "",
      }),
    ),
  );
}

function mockEstimate(eligible: () => number) {
  server.use(
    http.post(apiUrl("/api/v1/audiences/estimate"), () =>
      HttpResponse.json({
        matched: eligible() + 3,
        eligible: eligible(),
        excludedUnsubscribed: 2,
        excludedSuppressed: 1,
      }),
    ),
  );
}

describe("CampaignsPage", () => {
  it("given campaigns, when filtering by status, then the request includes it", async () => {
    // GIVEN
    const statuses: (string | null)[] = [];
    server.use(
      http.get(apiUrl("/api/v1/campaigns"), ({ request }) => {
        statuses.push(new URL(request.url).searchParams.get("status"));

        return HttpResponse.json(page([DRAFT]));
      }),
    );
    const { user } = renderWithProviders(<CampaignsPage />);
    expect(await screen.findByRole("link", { name: "November newsletter" })).toBeInTheDocument();

    // WHEN
    await user.selectOptions(screen.getByLabelText("Status"), "SENDING");

    // THEN
    await vi.waitFor(() => {
      expect(statuses.at(-1)).toBe("SENDING");
    });
  });
});

describe("NewCampaignPage", () => {
  it("given the form, when creating a draft, then it is posted and opened", async () => {
    // GIVEN
    setCsrfCookie();
    mockLookups();
    let body: unknown;
    server.use(
      http.post(apiUrl("/api/v1/campaigns"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(DRAFT, { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<NewCampaignPage />);

    // WHEN
    await user.type(screen.getByLabelText("Campaign name"), "November newsletter");
    await user.selectOptions(
      screen.getByLabelText("Template"),
      await screen.findByRole("option", { name: "Newsletter" }),
    );
    await user.selectOptions(
      screen.getByLabelText("Audience"),
      await screen.findByRole("option", { name: "Everyone" }),
    );
    await user.click(screen.getByRole("button", { name: "Create draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/campaigns/cmp1");
    });
    expect(body).toEqual({
      name: "November newsletter",
      templateId: "t1",
      audienceId: "a1",
      data: {},
      maxSendsPerMinute: 60,
    });
  });

  it("given no audience yet, when one is created in a new tab and the user returns, then it can be chosen", async () => {
    // GIVEN
    mockLookups();
    let audiences = [] as unknown[];
    server.use(http.get(apiUrl("/api/v1/audiences"), () => HttpResponse.json(page(audiences))));
    renderWithProviders(<NewCampaignPage />);
    const link = await screen.findByRole("link", { name: /Create an audience/ });

    // WHEN
    audiences = [{ id: "a1", key: "all", name: "Everyone", definition: {} }];
    window.dispatchEvent(new Event("focus"));

    // THEN
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    expect(await screen.findByRole("option", { name: "Everyone" })).toBeInTheDocument();
  });

  it("given missing choices, when creating, then each required choice is explained", async () => {
    // GIVEN
    mockLookups();
    const { user } = renderWithProviders(<NewCampaignPage />);

    // WHEN
    await user.click(screen.getByRole("button", { name: "Create draft" }));

    // THEN
    expect(await screen.findByText("Choose a marketing template.")).toBeInTheDocument();
    expect(screen.getByText("Choose an audience.")).toBeInTheDocument();
    expect(screen.getByText("Name is required.")).toBeInTheDocument();
  });
});

describe("CampaignDetail launch", () => {
  beforeEach(() => {
    setCsrfCookie();
    mockLookups();
    server.use(http.get(apiUrl("/api/v1/campaigns/cmp1"), () => HttpResponse.json(DRAFT)));
  });

  it("given the launch dialog, when the typed count matches the estimate, then the campaign is launched with that count", async () => {
    // GIVEN
    mockEstimate(() => 1250);
    let body: unknown;
    let status: Campaign["status"] = "DRAFT";
    server.use(
      http.get(apiUrl("/api/v1/campaigns/cmp1"), () => HttpResponse.json({ ...DRAFT, status })),
      http.post(apiUrl("/api/v1/campaigns/cmp1/launch"), async ({ request }) => {
        body = await request.json();
        status = "SENDING";

        return HttpResponse.json({ ...DRAFT, status });
      }),
      http.get(apiUrl("/api/v1/campaigns/cmp1/report"), () => HttpResponse.json(REPORT)),
    );
    const { user } = renderWithProviders(<CampaignDetail id="cmp1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Launch" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = await within(dialog).findByLabelText(
      "Type 1250 to confirm the recipient count",
    );
    await user.type(confirm, "1200");
    await user.click(within(dialog).getByRole("button", { name: "Send to 1,250 recipients" }));
    expect(await within(dialog).findByText("Type 1250 to confirm.")).toBeInTheDocument();
    await user.clear(confirm);
    await user.type(confirm, "1250");
    await user.click(within(dialog).getByRole("button", { name: "Send to 1,250 recipients" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({ expectedRecipients: 1250 });
    });
    expect(await screen.findByText("Sending")).toBeInTheDocument();
  });

  it("given the audience changed, when launching, then the new count is shown and must be confirmed again", async () => {
    // GIVEN
    let eligible = 10;
    mockEstimate(() => eligible);
    server.use(
      http.post(apiUrl("/api/v1/campaigns/cmp1/launch"), () => {
        eligible = 12;

        return HttpResponse.json(apiErrorBody(412, "PRECONDITION_FAILED", "Estimate changed"), {
          status: 412,
        });
      }),
    );
    const { user } = renderWithProviders(<CampaignDetail id="cmp1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Launch" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(
      await within(dialog).findByLabelText("Type 10 to confirm the recipient count"),
      "10",
    );
    await user.click(within(dialog).getByRole("button", { name: "Send to 10 recipients" }));

    // THEN
    expect(await within(dialog).findByText("Audience changed")).toBeInTheDocument();
    expect(
      await within(dialog).findByLabelText("Type 12 to confirm the recipient count"),
    ).toHaveValue("");
  });

  it("given an empty audience, when opening the launch dialog, then launching is not offered", async () => {
    // GIVEN
    mockEstimate(() => 0);
    const { user } = renderWithProviders(<CampaignDetail id="cmp1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Launch" }));

    // THEN
    expect(await screen.findByText("Nobody to send to")).toBeInTheDocument();
  });

  it("given the test dialog, when sending to two addresses, then both are posted", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.post(apiUrl("/api/v1/campaigns/cmp1/test"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({}, { status: 202 });
      }),
    );
    const { user } = renderWithProviders(<CampaignDetail id="cmp1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Send test" }));
    const dialog = await screen.findByRole("dialog");
    const field = within(dialog).getByLabelText("Recipients");
    await user.clear(field);
    await user.type(field, "a@x.io, b@x.io");
    await user.click(within(dialog).getByRole("button", { name: "Send test" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({ emails: ["a@x.io", "b@x.io"] });
    });
  });

  it("given a draft, when deleting it, then the list opens", async () => {
    // GIVEN
    server.use(
      http.delete(apiUrl("/api/v1/campaigns/cmp1"), () => new HttpResponse(null, { status: 204 })),
    );
    const { user } = renderWithProviders(<CampaignDetail id="cmp1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Delete campaign" }));
    await user.click(await screen.findByRole("button", { name: "Delete draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/campaigns");
    });
  });
});

describe("CampaignDetail while sending", () => {
  beforeEach(() => {
    setCsrfCookie();
    mockLookups();
    server.use(
      http.get(apiUrl("/api/v1/campaigns/cmp1/report"), () => HttpResponse.json(REPORT)),
      http.get(apiUrl("/api/v1/campaigns/cmp1/recipients"), () =>
        HttpResponse.json(
          page([
            {
              id: "r1",
              email: "ada@example.com",
              status: "QUEUED",
              messageId: "m1",
              messageStatus: "BOUNCED",
            },
            { id: "r2", email: "bob@example.com", status: "SKIPPED", skipReason: "SUPPRESSED" },
          ]),
        ),
      ),
    );
  });

  it("given a sending campaign, when pausing then cancelling, then each transition is posted", async () => {
    // GIVEN
    let status: Campaign["status"] = "SENDING";
    const actions: string[] = [];
    server.use(
      http.get(apiUrl("/api/v1/campaigns/cmp1"), () => HttpResponse.json({ ...DRAFT, status })),
      http.post(apiUrl("/api/v1/campaigns/cmp1/:action"), ({ params }) => {
        const action = String(params.action);
        actions.push(action);
        status = action === "pause" ? "PAUSED" : action === "resume" ? "SENDING" : "CANCELLED";

        return HttpResponse.json({ ...DRAFT, status });
      }),
    );
    const { user } = renderWithProviders(<CampaignDetail id="cmp1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Pause" }));
    await user.click(await screen.findByRole("button", { name: "Resume" }));
    await user.click(await screen.findByRole("button", { name: "Cancel campaign" }));
    await user.click(
      await within(await screen.findByRole("alertdialog")).findByRole("button", {
        name: "Cancel campaign",
      }),
    );

    // THEN
    await vi.waitFor(() => {
      expect(actions).toEqual(["pause", "resume", "cancel"]);
    });
  });

  it("given a completed campaign, when viewing it, then the report and recipients are shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/campaigns/cmp1"), () =>
        HttpResponse.json({ ...DRAFT, status: "COMPLETED" }),
      ),
    );
    const { user } = renderWithProviders(<CampaignDetail id="cmp1" />);

    // WHEN
    expect(await screen.findByText("42.1% open rate")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Recipients" }));

    // THEN
    expect(await screen.findByRole("link", { name: "View message" })).toHaveAttribute(
      "href",
      "/messages/m1",
    );
    expect(screen.queryByRole("button", { name: "Launch" })).not.toBeInTheDocument();
    const table = within(screen.getByRole("table"));
    expect(table.getByText("Bounced")).toBeInTheDocument();
    expect(table.getByText("Skipped")).toBeInTheDocument();
  });
});
