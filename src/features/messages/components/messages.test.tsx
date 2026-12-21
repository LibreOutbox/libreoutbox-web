import { fireEvent, screen, within } from "@testing-library/react";
import { http, HttpResponse, type JsonBodyType } from "msw";

import { formatDateTime } from "@/lib/format";
import { apiErrorBody, apiUrl, cursorPage, page, setCsrfCookie } from "@/testing/api";
import {
  buildCampaign,
  buildMessage,
  buildMessagePreview,
  buildTemplate,
} from "@/testing/fixtures";
import { routerMock, setTestLocation } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import type { MessageDetail as MessageDetailData } from "../api/messages";
import { MessageDetail } from "./message-detail";
import { MessagesPage } from "./messages-page";

const MESSAGE = buildMessage({ subject: "Welcome!" });

/** Requests of `GET /messages`, as query strings. */
function captureMessageQueries(respond: (url: URL) => JsonBodyType = () => cursorPage([MESSAGE])) {
  const queries: string[] = [];
  server.use(
    http.get(apiUrl("/api/v1/messages"), ({ request }) => {
      const url = new URL(request.url);
      queries.push(url.search);

      return HttpResponse.json(respond(url));
    }),
  );

  return queries;
}

describe("MessagesPage", () => {
  beforeEach(() => {
    server.use(
      http.get(apiUrl("/api/v1/templates"), () =>
        HttpResponse.json(page([buildTemplate({ id: "t1", key: "welcome", name: "Welcome" })])),
      ),
      http.get(apiUrl("/api/v1/campaigns"), () =>
        HttpResponse.json(page([buildCampaign({ id: "cmp1", name: "November" })])),
      ),
    );
  });

  it("given messages, when the page loads, then recipient, status, subject, template, origin and sent time are listed", async () => {
    // GIVEN
    captureMessageQueries();

    // WHEN
    renderWithProviders(<MessagesPage />);

    // THEN
    expect(await screen.findByRole("link", { name: "ada@example.com" })).toHaveAttribute(
      "href",
      "/messages/m1",
    );
    const row = screen.getByRole("link", { name: "ada@example.com" }).closest("tr");
    expect(row).not.toBeNull();
    const cells = within(row as HTMLElement);
    expect(cells.getByText("Sent")).toBeInTheDocument();
    expect(cells.getByText("Welcome!")).toBeInTheDocument();
    expect(cells.getByText("welcome")).toBeInTheDocument();
    expect(cells.getByText("API")).toBeInTheDocument();
  });

  it("given a row, when clicking it, then the message opens", async () => {
    // GIVEN
    captureMessageQueries();
    const { user } = renderWithProviders(<MessagesPage />);

    // WHEN
    await user.click(await screen.findByText("Welcome!"));

    // THEN
    expect(routerMock.push).toHaveBeenCalledWith("/messages/m1");
  });

  it("given a contact filter in the URL, when the page loads, then it is applied and can be cleared", async () => {
    // GIVEN
    const queries = captureMessageQueries();
    setTestLocation("/messages?contactId=c1abcdef99");
    const { user } = renderWithProviders(<MessagesPage />);
    await screen.findByRole("link", { name: "ada@example.com" });

    // WHEN
    await user.click(screen.getByRole("button", { name: /Clear contact filter/ }));

    // THEN
    expect(queries[0]).toContain("contactId=c1abcdef99");
    expect(routerMock.replace).toHaveBeenLastCalledWith("/messages", { scroll: false });
  });

  it("given the filters and search, when applied, then the URL and request carry them and the empty state says no match", async () => {
    // GIVEN
    const queries = captureMessageQueries(() => cursorPage([]));
    setTestLocation("/messages");
    const { user } = renderWithProviders(<MessagesPage />);
    await screen.findByRole("option", { name: "November" });

    // WHEN
    await user.type(screen.getByRole("searchbox", { name: "Search messages" }), "order-42{Enter}");
    await user.selectOptions(screen.getByLabelText("Status"), "FAILED");
    await user.selectOptions(screen.getByLabelText("Origin"), "CAMPAIGN");
    await user.selectOptions(screen.getByLabelText("Template"), "welcome");
    await user.selectOptions(screen.getByLabelText("Campaign"), "cmp1");
    fireEvent.change(screen.getByLabelText("Created from"), { target: { value: "2026-11-01" } });

    // THEN
    expect(routerMock.replace).toHaveBeenLastCalledWith(
      "/messages?q=order-42&status=FAILED&origin=CAMPAIGN&templateKey=welcome&campaignId=cmp1&from=2026-11-01",
      { scroll: false },
    );
    await vi.waitFor(() => {
      const query = new URLSearchParams(queries.at(-1));
      expect(Object.fromEntries(query)).toEqual({
        size: "20",
        q: "order-42",
        status: "FAILED",
        origin: "CAMPAIGN",
        templateKey: "welcome",
        campaignId: "cmp1",
        from: new Date(2026, 10, 1).toISOString(),
      });
    });
    expect(await screen.findByText("No matching messages")).toBeInTheDocument();
  });

  it("given a campaign filter for a campaign outside the options, when the page loads, then it is kept and can be cleared", async () => {
    // GIVEN
    const queries = captureMessageQueries(() => cursorPage([]));
    setTestLocation("/messages?campaignId=cmp12345678");
    const { user } = renderWithProviders(<MessagesPage />);
    const kept = await screen.findByRole("option", { name: "Campaign cmp12345…" });

    // WHEN
    await user.selectOptions(screen.getByLabelText("Campaign"), "");

    // THEN
    expect(kept).toHaveValue("cmp12345678");
    expect(queries[0]).toContain("campaignId=cmp12345678");
    expect(routerMock.replace).toHaveBeenLastCalledWith("/messages", { scroll: false });
  });

  it("given more messages than one page, when paging forward and back, then the cursor is followed", async () => {
    // GIVEN
    const queries = captureMessageQueries((url) =>
      url.searchParams.get("cursor") === "c2"
        ? cursorPage([buildMessage({ id: "m2", recipient: "grace@example.com" })])
        : cursorPage([MESSAGE], "c2"),
    );
    setTestLocation("/messages");
    const { user } = renderWithProviders(<MessagesPage />);
    await screen.findByRole("link", { name: "ada@example.com" });

    // WHEN
    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByRole("link", { name: "grace@example.com" });
    await user.click(screen.getByRole("button", { name: "Previous" }));

    // THEN
    expect(queries).toContain("?cursor=c2&size=20");
    expect(await screen.findByRole("link", { name: "ada@example.com" })).toBeInTheDocument();
    expect(routerMock.replace).toHaveBeenLastCalledWith("/messages", { scroll: false });
  });

  it("given the search help, when hovering it, then the searchable identifiers are listed", async () => {
    // GIVEN
    captureMessageQueries();
    const { user } = renderWithProviders(<MessagesPage />);

    // WHEN
    await user.hover(screen.getByRole("button", { name: "What you can search" }));

    // THEN
    const tip = await screen.findByRole("tooltip");
    expect(within(tip).getByText("Idempotency key")).toBeInTheDocument();
    expect(within(tip).getByText("Provider message ID")).toBeInTheDocument();
  });

  it("given a failed load, when retrying, then the list loads", async () => {
    // GIVEN
    let fail = true;
    server.use(
      http.get(apiUrl("/api/v1/messages"), () =>
        fail
          ? HttpResponse.json(apiErrorBody(500, "INTERNAL_ERROR", "Boom"), { status: 500 })
          : HttpResponse.json(cursorPage([MESSAGE])),
      ),
    );
    const { user } = renderWithProviders(<MessagesPage />);
    expect(await screen.findByText("Boom")).toBeInTheDocument();

    // WHEN
    fail = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));

    // THEN
    expect(await screen.findByRole("link", { name: "ada@example.com" })).toBeInTheDocument();
  });

  it("given the send dialog, when sending a published template, then the message opens", async () => {
    // GIVEN
    setCsrfCookie();
    let body: unknown;
    captureMessageQueries(() => cursorPage([]));
    server.use(
      http.get(apiUrl("/api/v1/templates"), () =>
        HttpResponse.json(
          page([
            buildTemplate({ id: "t1", key: "welcome", name: "Welcome", publishedRevision: 1 }),
            buildTemplate({
              id: "t2",
              key: "draft",
              name: "Draft",
              publishedRevision: null,
            }),
          ]),
        ),
      ),
      http.post(apiUrl("/api/v1/messages"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ id: "m9", status: "QUEUED" }, { status: 202 });
      }),
    );
    const { user } = renderWithProviders(<MessagesPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: /Send/ }))[0]!);
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByRole("option", { name: "Draft (draft)" })).toBeDisabled();
    await user.selectOptions(within(dialog).getByLabelText("Template"), "welcome");
    await user.type(within(dialog).getByLabelText("Recipient email"), "grace@example.com");
    await user.type(within(dialog).getByLabelText("Idempotency key"), "signup-1");
    await user.click(within(dialog).getByRole("button", { name: "Send" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/messages/m9");
    });
    expect(body).toEqual({
      template: "welcome",
      to: { email: "grace@example.com" },
      data: {},
      idempotencyKey: "signup-1",
    });
  });
});

describe("MessageDetail", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    server.use(
      http.get(apiUrl("/api/v1/messages/m1/preview"), () =>
        HttpResponse.json(buildMessagePreview()),
      ),
    );
  });

  it("given a message with lifecycle events, when viewing it, then the timeline is shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/messages/m1"), () =>
        HttpResponse.json({
          ...MESSAGE,
          campaignId: "cmp1",
          events: [
            {
              type: "QUEUED",
              automated: false,
              source: "LIBREOUTBOX",
              occurredAt: "2026-11-27T10:00:00Z",
            },
            {
              type: "DELIVERED",
              automated: false,
              source: "PROVIDER",
              occurredAt: "2026-11-27T10:00:05Z",
            },
            {
              type: "CLICKED",
              automated: false,
              source: "PROVIDER",
              occurredAt: "2026-11-27T10:05:00Z",
              url: "https://example.com/pricing",
            },
          ],
          openTracking: "LIBREOUTBOX",
          clickTracking: "PROVIDER",
        }),
      ),
    );

    // WHEN
    renderWithProviders(<MessageDetail id="m1" />);

    // THEN
    expect(await screen.findByText("Delivered")).toBeInTheDocument();
    expect(screen.getByText("https://example.com/pricing")).toBeInTheDocument();
    expect(screen.getByText(/reported by the provider/)).toBeInTheDocument();
    expect(screen.getByText("Opens: LibreOutbox · Clicks: provider")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View campaign" })).toHaveAttribute(
      "href",
      "/campaigns/cmp1",
    );
    expect(await screen.findByTitle("Preview of Welcome!")).toBeInTheDocument();
  });

  it("given a queued message on screen, when it is sent and opened, then the page updates without a reload", async () => {
    // GIVEN
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let current: MessageDetailData = {
      ...MESSAGE,
      status: "QUEUED",
      sentAt: null,
      events: [],
    };
    let requests = 0;
    server.use(
      http.get(apiUrl("/api/v1/messages/m1"), () => {
        requests += 1;
        return HttpResponse.json(current);
      }),
    );
    renderWithProviders(<MessageDetail id="m1" />);
    expect(await screen.findByText("No lifecycle events yet.")).toBeVisible();

    // WHEN
    current = {
      ...MESSAGE,
      status: "SENT",
      sentAt: new Date().toISOString(),
      events: [
        {
          type: "OPENED",
          automated: false,
          source: "PROVIDER",
          occurredAt: new Date().toISOString(),
        },
      ],
    };
    await vi.advanceTimersByTimeAsync(3500);

    // THEN
    expect(await screen.findByText(/^Opened/)).toBeVisible();
    expect(screen.queryByText("No lifecycle events yet.")).toBeNull();
    expect(requests).toBeGreaterThan(1);
  });

  it("given a sent message, when returning to the tab, then new provider events appear", async () => {
    // GIVEN
    let events = MESSAGE.events;
    server.use(
      http.get(apiUrl("/api/v1/messages/m1"), () =>
        HttpResponse.json({
          ...MESSAGE,
          openTracking: "PROVIDER",
          clickTracking: "PROVIDER",
          events,
        }),
      ),
    );
    renderWithProviders(<MessageDetail id="m1" />);
    expect(await screen.findByText("No lifecycle events yet.")).toBeVisible();

    // WHEN
    events = [
      { type: "OPENED", automated: true, source: "PROVIDER", occurredAt: "2026-11-27T10:01:00Z" },
      {
        type: "CLICKED",
        automated: false,
        source: "PROVIDER",
        occurredAt: "2026-11-27T10:05:00Z",
        url: "https://example.com/news",
      },
    ];
    window.dispatchEvent(new Event("focus"));

    // THEN
    expect(await screen.findByText("https://example.com/news")).toBeVisible();
    expect(screen.getByText("Privacy proxy")).toBeVisible();
    expect(screen.getByText(/loaded the tracking image before the email was read/)).toBeVisible();
  });

  it("given an unknown message, when viewing it, then the error is shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/messages/m1"), () =>
        HttpResponse.json(apiErrorBody(404, "NOT_FOUND", "Message not found."), { status: 404 }),
      ),
    );

    // WHEN
    renderWithProviders(<MessageDetail id="m1" />);

    // THEN
    expect(await screen.findByText("Not found")).toBeInTheDocument();
  });

  it("given a queued message, when cancelling, then the cancel endpoint is called and attempts are listed", async () => {
    // GIVEN
    setCsrfCookie();
    let status = "QUEUED";
    server.use(
      http.get(apiUrl("/api/v1/messages/m1"), () =>
        HttpResponse.json({
          ...MESSAGE,
          status,
          deliveryAttempts: [
            {
              attempt: 1,
              createdAt: "2026-11-27T10:00:00Z",
              outcome: "RETRY",
              errorCode: "SMTP_TEMPORARY_FAILURE",
            },
          ],
        }),
      ),
      http.post(apiUrl("/api/v1/messages/m1/cancel"), () => {
        status = "CANCELLED";

        return HttpResponse.json({ ...MESSAGE, status });
      }),
    );
    const { user } = renderWithProviders(<MessageDetail id="m1" />);
    expect(await screen.findByText("SMTP_TEMPORARY_FAILURE")).toBeInTheDocument();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Cancel message" }));
    await user.click(
      await within(await screen.findByRole("alertdialog")).findByRole("button", {
        name: "Cancel message",
      }),
    );

    // THEN
    expect(await screen.findByText("Cancelled", { selector: "span" })).toBeInTheDocument();
  });

  it("given a message that failed to render, when viewing it, then the cause and a link to the template are shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/messages/m1"), () =>
        HttpResponse.json(buildMessage({ status: "FAILED", errorCode: "RENDER_MISSING_VARIABLE" })),
      ),
    );

    // WHEN
    renderWithProviders(<MessageDetail id="m1" />);

    // THEN
    expect(await screen.findByText("A template variable was missing")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the template" })).toHaveAttribute(
      "href",
      "/templates/t1",
    );
  });
  it("given a message that expired in the queue, when viewing it, then its deadline and the cause are shown", async () => {
    // GIVEN
    const expiresAt = "2026-03-01T10:00:00Z";
    server.use(
      http.get(apiUrl("/api/v1/messages/m1"), () =>
        HttpResponse.json(
          buildMessage({ status: "CANCELLED", errorCode: "MESSAGE_EXPIRED", expiresAt }),
        ),
      ),
    );

    // WHEN
    renderWithProviders(<MessageDetail id="m1" />);

    // THEN
    expect(await screen.findByText("Expired before sending")).toBeInTheDocument();
    expect(screen.getByText("Expires").nextElementSibling).toHaveTextContent(
      formatDateTime(expiresAt),
    );
  });
});
