import { screen, within } from "@testing-library/react";
import { http, HttpResponse, type JsonBodyType } from "msw";

import { apiErrorBody, apiUrl } from "@/testing/api";
import { buildMessagePreview } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { MessagePreviewCard } from "./message-preview-card";

const PREVIEW_PATH = "/api/v1/messages/m1/preview";

function respondWith(body: JsonBodyType, status = 200) {
  server.use(http.get(apiUrl(PREVIEW_PATH), () => HttpResponse.json(body, { status })));
}

describe("MessagePreviewCard", () => {
  it("given a preview, when it loads, then the HTML renders sandboxed without navigable links and tracking is explained", async () => {
    // GIVEN
    respondWith(buildMessagePreview());

    // WHEN
    renderWithProviders(<MessagePreviewCard messageId="m1" />);

    // THEN
    const frame = await screen.findByTitle("Preview of Welcome!");
    expect(frame).toHaveAttribute("sandbox", "");
    expect(frame.getAttribute("srcdoc")).toContain("<a>Get started</a>");
    expect(frame.getAttribute("srcdoc")).not.toContain('href="https://example.com/start"');
    expect(screen.getByText(/tracking disabled/)).toBeInTheDocument();
    expect(screen.getByText("Welcome!")).toBeInTheDocument();
  });

  it("given the Text tab, when selected, then the plain-text body is shown", async () => {
    // GIVEN
    respondWith(buildMessagePreview());
    const { user } = renderWithProviders(<MessagePreviewCard messageId="m1" />);

    // WHEN
    await user.click(await screen.findByRole("tab", { name: "Text" }));

    // THEN
    expect(
      await screen.findByText(/Get started: https:\/\/example.com\/start/),
    ).toBeInTheDocument();
  });

  it("given a link, when opening it, then a confirmation names the destination and opens it in a new tab without opener or referrer", async () => {
    // GIVEN
    respondWith(buildMessagePreview());
    const { user } = renderWithProviders(<MessagePreviewCard messageId="m1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: /example.com/ }));

    // THEN
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText("You are leaving LibreOutbox to open https://example.com/start"),
    ).toBeInTheDocument();
    expect(within(dialog).queryByText(/one-time link/)).not.toBeInTheDocument();
    const open = within(dialog).getByRole("link", { name: "Open link" });
    expect(open).toHaveAttribute("href", "https://example.com/start");
    expect(open).toHaveAttribute("target", "_blank");
    expect(open).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("given a possibly one-time link, when opening it, then a stronger warning is shown", async () => {
    // GIVEN
    respondWith(
      buildMessagePreview({
        links: [{ url: "https://example.com/reset?token=abc", possiblyOneTime: true }],
      }),
    );
    const { user } = renderWithProviders(<MessagePreviewCard messageId="m1" />);
    expect(await screen.findByText("May be one-time")).toBeInTheDocument();

    // WHEN
    await user.click(screen.getByRole("button", { name: /example.com/ }));

    // THEN
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText(
        "This looks like a one-time link (e.g. password reset or sign-in). Opening it may use it up for the real recipient.",
      ),
    ).toBeInTheDocument();
  });

  it("given the confirmation, when cancelling, then nothing opens and the dialog closes", async () => {
    // GIVEN
    respondWith(buildMessagePreview());
    const { user } = renderWithProviders(<MessagePreviewCard messageId="m1" />);
    await user.click(await screen.findByRole("button", { name: /example.com/ }));

    // WHEN
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancel" }),
    );

    // THEN
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it.each([
    [
      [{ url: "javascript:alert(1)", possiblyOneTime: false }],
      "cannot be opened from the dashboard",
    ],
    [[], "This email has no links."],
  ])("given links %j, when listing, then they cannot be opened", async (links, text) => {
    // GIVEN
    respondWith(buildMessagePreview({ links }));

    // WHEN
    renderWithProviders(<MessagePreviewCard messageId="m1" />);

    // THEN
    expect(await screen.findByText(new RegExp(text))).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /alert/ })).not.toBeInTheDocument();
  });

  it("given purged content, when loading, then a friendly retention notice is shown", async () => {
    // GIVEN
    respondWith(apiErrorBody(410, "MESSAGE_CONTENT_EXPIRED", "Content expired."), 410);

    // WHEN
    renderWithProviders(<MessagePreviewCard messageId="m1" />);

    // THEN
    expect(await screen.findByText("Content no longer available")).toBeInTheDocument();
    expect(screen.getByText(/retention period/)).toBeInTheDocument();
    expect(screen.queryByTitle(/Preview of/)).not.toBeInTheDocument();
  });

  it("given the renderer is down, when retrying after it recovers, then the preview renders", async () => {
    // GIVEN
    let down = true;
    server.use(
      http.get(apiUrl(PREVIEW_PATH), () =>
        down
          ? HttpResponse.json(apiErrorBody(503, "SERVICE_UNAVAILABLE", "Renderer down."), {
              status: 503,
            })
          : HttpResponse.json(buildMessagePreview()),
      ),
    );
    const { user } = renderWithProviders(<MessagePreviewCard messageId="m1" />);
    expect(await screen.findByText("The preview cannot be rendered right now")).toBeInTheDocument();

    // WHEN
    down = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));

    // THEN
    expect(await screen.findByTitle("Preview of Welcome!")).toBeInTheDocument();
  });

  it("given another error, when loading, then the error state offers a retry", async () => {
    // GIVEN
    respondWith(apiErrorBody(500, "INTERNAL_ERROR", "Something broke."), 500);

    // WHEN
    renderWithProviders(<MessagePreviewCard messageId="m1" />);

    // THEN
    expect(await screen.findByText("Could not load the preview")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
