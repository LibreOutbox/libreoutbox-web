import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, cursorPage, page, setCsrfCookie } from "@/testing/api";
import { buildMe } from "@/testing/fixtures";
import { routerMock, setTestLocation } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import type { Contact } from "../api/types";
import { ContactDetail } from "./contact-detail";
import { ContactsPage } from "./contacts-page";

const ADA: Contact = {
  id: "c1",
  email: "ada@example.com",
  externalId: "user-42",
  subscribed: true,
  attributes: { plan: "pro" },
  status: "ACTIVE",
  createdAt: "2026-11-20T10:00:00Z",
  updatedAt: "2026-11-21T10:00:00Z",
};

describe("ContactsPage", () => {
  it("given contacts, when the page loads, then they are listed with links to their details", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/contacts"), () => HttpResponse.json(page([ADA]))));

    // WHEN
    renderWithProviders(<ContactsPage />);

    // THEN
    expect(await screen.findByRole("link", { name: "ada@example.com" })).toHaveAttribute(
      "href",
      "/contacts/c1",
    );
    expect(screen.getByText("user-42")).toBeInTheDocument();
  });

  it("given a search and filter, when applied, then the URL and the request include them", async () => {
    // GIVEN
    const queries: string[] = [];
    server.use(
      http.get(apiUrl("/api/v1/contacts"), ({ request }) => {
        queries.push(new URL(request.url).search);

        return HttpResponse.json(page([]));
      }),
    );
    setTestLocation("/contacts");
    const { user } = renderWithProviders(<ContactsPage />);

    // WHEN
    await user.type(screen.getByRole("searchbox", { name: "Search contacts" }), "ada{Enter}");
    await user.selectOptions(screen.getByLabelText("Marketing subscription"), "false");

    // THEN
    expect(routerMock.replace).toHaveBeenLastCalledWith("/contacts?q=ada&subscribed=false", {
      scroll: false,
    });
    await vi.waitFor(() => {
      expect(queries.at(-1)).toBe("?page=0&size=20&q=ada&subscribed=false");
    });
    expect(await screen.findByText("No matching contacts")).toBeInTheDocument();
  });

  it("given no contacts and a viewer, when the page loads, then the empty state has no create action", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("VIEWER"))),
      http.get(apiUrl("/api/v1/contacts"), () => HttpResponse.json(page([]))),
    );

    // WHEN
    renderWithProviders(<ContactsPage />);

    // THEN
    expect(await screen.findByText("No contacts yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New contact" })).not.toBeInTheDocument();
  });

  it("given the create dialog, when saving a contact with attributes, then it is posted and opened", async () => {
    // GIVEN
    setCsrfCookie();
    let body: unknown;
    server.use(
      http.get(apiUrl("/api/v1/contacts"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/contacts"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ ...ADA, id: "c9" }, { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<ContactsPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "New contact" }))[0]!);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Email"), "grace@example.com");
    await user.click(within(dialog).getByRole("button", { name: "Add attribute" }));
    await user.type(within(dialog).getByLabelText("Key 1"), "plan");
    await user.type(within(dialog).getByLabelText("Value 1"), "team");
    await user.click(within(dialog).getByRole("button", { name: "Create contact" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/contacts/c9");
    });
    expect(body).toEqual({
      email: "grace@example.com",
      subscribed: false,
      attributes: { plan: "team" },
    });
  });

  it("given a duplicate email, when saving, then the server error is shown on the email field", async () => {
    // GIVEN
    setCsrfCookie();
    server.use(
      http.get(apiUrl("/api/v1/contacts"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/contacts"), () =>
        HttpResponse.json(
          apiErrorBody(409, "CONFLICT", "Conflict", [
            { field: "email", message: "already exists" },
          ]),
          { status: 409 },
        ),
      ),
    );
    const { user } = renderWithProviders(<ContactsPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "New contact" }))[0]!);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Email"), "ada@example.com");
    await user.click(within(dialog).getByRole("button", { name: "Create contact" }));

    // THEN
    expect(await within(dialog).findByText("Already exists.")).toBeInTheDocument();
  });
});

describe("ContactDetail", () => {
  beforeEach(() => {
    server.use(
      http.get(apiUrl("/api/v1/contacts/c1"), () => HttpResponse.json(ADA)),
      http.get(apiUrl("/api/v1/contacts/c1/activity"), ({ request }) =>
        HttpResponse.json(
          new URL(request.url).searchParams.get("cursor") === "older"
            ? cursorPage([
                {
                  id: "e0",
                  type: "event",
                  title: "signup.completed",
                  occurredAt: "2026-11-01T10:00:00Z",
                  details: {},
                },
              ])
            : cursorPage(
                [
                  {
                    id: "m1",
                    type: "message",
                    title: "welcome",
                    occurredAt: "2026-11-21T10:00:00Z",
                    details: { status: "SENT", subject: "Welcome!", nested: { a: 1 } },
                    messageId: "msg-1",
                    templateKey: "welcome",
                    subject: "Welcome!",
                  },
                  {
                    id: "e1",
                    type: "event",
                    title: "order.completed",
                    occurredAt: "2026-11-20T10:00:00Z",
                    details: { orderId: "7" },
                  },
                ],
                "older",
              ),
        ),
      ),
    );
  });

  it("given a contact, when the page loads, then details, attributes and activity are shown", async () => {
    // WHEN
    renderWithProviders(<ContactDetail id="c1" />);

    // THEN
    expect(await screen.findByRole("heading", { name: "ada@example.com" })).toBeInTheDocument();
    expect(screen.getByText("plan")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Welcome!" })).toHaveAttribute(
      "href",
      "/messages/msg-1",
    );
    expect(screen.getByText("status: SENT")).toBeInTheDocument();
    expect(screen.getByText("orderId: 7")).toBeInTheDocument();
  });

  it("given older activity, when loading more, then it is appended below", async () => {
    // GIVEN
    const { user } = renderWithProviders(<ContactDetail id="c1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Load older activity" }));

    // THEN
    expect(await screen.findByText("signup.completed")).toBeInTheDocument();
    expect(screen.getByText("order.completed")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load older activity" })).not.toBeInTheDocument();
  });

  it("given an edited contact, when removing an attribute and the external ID, then the patch clears them", async () => {
    // GIVEN
    setCsrfCookie();
    let body: unknown;
    server.use(
      http.patch(apiUrl("/api/v1/contacts/c1"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ ...ADA, externalId: null, attributes: {} });
      }),
    );
    const { user } = renderWithProviders(<ContactDetail id="c1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    await user.clear(within(dialog).getByLabelText("External ID"));
    await user.click(within(dialog).getByRole("button", { name: "Remove attribute 1" }));
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({
        email: "ada@example.com",
        externalId: "",
        subscribed: true,
        attributes: { plan: null },
      });
    });
  });

  it("given the erase confirmation, when confirmed, then the contact is deleted and the list opens", async () => {
    // GIVEN
    setCsrfCookie();
    let deleted = false;
    server.use(
      http.delete(apiUrl("/api/v1/contacts/c1"), () => {
        deleted = true;

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithProviders(<ContactDetail id="c1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Erase" }));
    await user.click(await screen.findByRole("button", { name: "Erase contact" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/contacts");
    });
    expect(deleted).toBe(true);
  });

  it("given a missing contact, when the page loads, then the error is shown", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/contacts/c1"), () =>
        HttpResponse.json(apiErrorBody(404, "NOT_FOUND", "Contact not found."), { status: 404 }),
      ),
    );

    // WHEN
    renderWithProviders(<ContactDetail id="c1" />);

    // THEN
    expect(await screen.findByText("Not found")).toBeInTheDocument();
  });
});
