import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiUrl, page, setCsrfCookie } from "@/testing/api";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { EventsPage } from "./events-page";

describe("EventsPage", () => {
  it("given a name filter, when searching, then the request filters by name", async () => {
    // GIVEN
    const names: (string | null)[] = [];
    server.use(
      http.get(apiUrl("/api/v1/events"), ({ request }) => {
        names.push(new URL(request.url).searchParams.get("name"));

        return HttpResponse.json(page([]));
      }),
    );
    const { user } = renderWithProviders(<EventsPage />);

    // WHEN
    await user.type(
      screen.getByRole("searchbox", { name: "Filter by event name" }),
      "order.completed{Enter}",
    );

    // THEN
    await vi.waitFor(() => {
      expect(names.at(-1)).toBe("order.completed");
    });
  });

  it("given events with and without a contact, when listing, then contacts are named by address", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/events"), () =>
        HttpResponse.json(
          page([
            {
              id: "e1",
              eventId: "evt-1",
              name: "order.completed",
              contactId: "c1",
              contactEmail: "ada@example.com",
              data: {},
              occurredAt: "2026-11-28T10:00:00Z",
              createdAt: "2026-11-28T10:00:00Z",
            },
          ]),
        ),
      ),
    );

    // WHEN
    renderWithProviders(<EventsPage />);

    // THEN
    expect(await screen.findByRole("link", { name: "ada@example.com" })).toHaveAttribute(
      "href",
      "/contacts/c1",
    );
  });

  it("given a duplicate event ID, when tracking, then the user is told it was not recorded again", async () => {
    // GIVEN
    setCsrfCookie();
    server.use(
      http.get(apiUrl("/api/v1/events"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/events"), () =>
        HttpResponse.json(
          { id: "e1", eventId: "evt-1", contactId: "c1", duplicate: true },
          { status: 202 },
        ),
      ),
    );
    const { user } = renderWithProviders(<EventsPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "Track event" }))[0]!);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Event name"), "order.completed");
    await user.type(within(dialog).getByLabelText("Contact"), "ada@example.com");
    await user.type(within(dialog).getByLabelText("Event ID"), "evt-1");
    await user.click(within(dialog).getByRole("button", { name: "Track event" }));

    // THEN
    expect(
      await screen.findByText(
        "This event ID was already tracked; the event was not recorded again.",
      ),
    ).toBeInTheDocument();
  });

  it("given events, when clicking one, then its data is shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/events"), () =>
        HttpResponse.json(
          page([
            {
              id: "e1",
              name: "order.completed",
              contactId: "c1",
              contactEmail: "ada@example.com",
              correlationKey: "order-7",
              data: { total: 42 },
              receivedAt: "2026-11-27T10:00:00Z",
            },
          ]),
        ),
      ),
    );
    const { user } = renderWithProviders(<EventsPage />);

    // WHEN
    await user.click(await screen.findByText("order.completed"));

    // THEN
    const sheet = await screen.findByRole("dialog");
    expect(within(sheet).getByText(/"total": 42/)).toBeInTheDocument();
  });

  it.each([
    { name: "contact.unsubscribed", linked: true },
    { name: "order.completed", linked: false },
  ])(
    "given a $name event with a message ID, when opening it, then the email is linked: $linked",
    async ({ name, linked }) => {
      // GIVEN
      server.use(
        http.get(apiUrl("/api/v1/events"), () =>
          HttpResponse.json(
            page([
              {
                id: "e1",
                eventId: "evt-1",
                name,
                contactId: "c1",
                contactEmail: "ada@example.com",
                data: { source: "API", messageId: "m1" },
                occurredAt: "2026-11-28T10:00:00Z",
                createdAt: "2026-11-28T10:00:00Z",
              },
            ]),
          ),
        ),
      );
      const { user } = renderWithProviders(<EventsPage />);

      // WHEN
      await user.click(await screen.findByText(name));

      // THEN
      const sheet = await screen.findByRole("dialog");
      const link = within(sheet).queryByRole("link", { name: "View email" });
      expect(link?.getAttribute("href") ?? null).toBe(linked ? "/messages/m1" : null);
    },
  );

  it("given the track dialog, when tracking an event by external ID, then the contract payload is posted", async () => {
    // GIVEN
    setCsrfCookie();
    let body: unknown;
    server.use(
      http.get(apiUrl("/api/v1/events"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/events"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(
          { id: "e9", eventId: null, contactId: "c1", duplicate: false },
          { status: 202 },
        );
      }),
    );
    const { user } = renderWithProviders(<EventsPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "Track event" }))[0]!);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Event name"), "user.signed_up");
    await user.selectOptions(within(dialog).getByLabelText("Contact by"), "externalId");
    await user.type(within(dialog).getByLabelText("Contact"), "user-42");
    await user.click(within(dialog).getByRole("button", { name: "Track event" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({
        name: "user.signed_up",
        contact: { externalId: "user-42" },
        data: {},
      });
    });
  });
});
