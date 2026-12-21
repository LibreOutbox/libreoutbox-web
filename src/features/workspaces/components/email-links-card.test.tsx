import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import {
  buildMe,
  buildWorkspace as buildWorkspaceFixture,
  LINK_DEFAULTS,
  WORKSPACE_ID,
} from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import type { Workspace } from "../api/workspaces";
import { EmailLinksCard } from "./email-links-card";

const DEFAULTS = LINK_DEFAULTS;

function buildWorkspace(links: Workspace["links"] = {}): Workspace {
  return buildWorkspaceFixture({ links });
}

/** Captures PATCH bodies and answers with the workspace the server would store. */
function capturePatches(respond: () => Workspace) {
  const bodies: unknown[] = [];

  server.use(
    http.patch(apiUrl(`/api/v1/workspaces/${WORKSPACE_ID}`), async ({ request }) => {
      bodies.push(await request.json());

      return HttpResponse.json(respond());
    }),
  );

  return bodies;
}

async function renderCard(workspace: Workspace) {
  const onSaved = vi.fn();
  const view = renderWithProviders(<EmailLinksCard workspace={workspace} onSaved={onSaved} />);
  const first = screen.getByLabelText("One-click unsubscribe");
  await vi.waitFor(() => {
    expect(first).not.toHaveAttribute("readonly");
  });

  return { ...view, onSaved };
}

describe("EmailLinksCard", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given no templates, when the card loads, then each link shows its default as placeholder and example", async () => {
    // WHEN
    await renderCard(buildWorkspace());

    // THEN
    expect(screen.getByLabelText("Click tracking")).toHaveAttribute(
      "placeholder",
      DEFAULTS.clickTrackingUrl,
    );
    expect(screen.getByText("https://api.example.com/api/t/c/a1b2c3d4e5f6/0")).toBeInTheDocument();
    expect(screen.getAllByText("Default")).toHaveLength(5);
    expect(screen.getByRole("button", { name: "Save links" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reset all to default" })).toBeDisabled();
  });

  it("given an owner, when entering a template and saving, then only that link is sent, trimmed", async () => {
    // GIVEN
    const bodies = capturePatches(() =>
      buildWorkspace({ openTrackingUrl: "https://links.acme.io/o/{token}" }),
    );
    const { user, onSaved } = await renderCard(buildWorkspace());
    const open = screen.getByLabelText("Open tracking");

    // WHEN
    await user.click(open);
    await user.paste("  https://links.acme.io/o/{token}  ");
    expect(screen.getByText("https://links.acme.io/o/a1b2c3d4e5f6")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save links" }));

    // THEN
    await vi.waitFor(() => {
      expect(bodies).toEqual([{ links: { openTrackingUrl: "https://links.acme.io/o/{token}" } }]);
    });
    expect(await screen.findByText("Email links saved")).toBeInTheDocument();
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ links: { openTrackingUrl: "https://links.acme.io/o/{token}" } }),
    );
  });

  it("given a new contact attribute in an unsubscribe link, when saving, then it warns before sending anything", async () => {
    // GIVEN
    const unsubscribeUrl =
      "https://app.example.org/email/preferences/{contact.attributes.preferenceKey}/unsubscribe?emailReference={token}";
    const bodies = capturePatches(() => buildWorkspace({ unsubscribeUrl }));
    const { user } = await renderCard(buildWorkspace());
    await user.click(screen.getByLabelText("Unsubscribe link"));
    await user.paste(unsubscribeUrl);

    // WHEN
    await user.click(screen.getByRole("button", { name: "Save links" }));

    // THEN
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText(
        /without the attribute "preferenceKey" will not receive marketing email/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "https://app.example.org/email/preferences/sample-key/unsubscribe?emailReference=a1b2c3d4e5f6",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("missing")).not.toBeInTheDocument();
    expect(bodies).toEqual([]);
  });

  it("given the attribute warning, when confirming, then the template is saved and the dialog closes", async () => {
    // GIVEN
    const unsubscribeUrl = "https://app.example.org/u/{contact.attributes.preferenceKey}";
    const bodies = capturePatches(() => buildWorkspace({ unsubscribeUrl }));
    const { user, onSaved } = await renderCard(buildWorkspace());
    await user.click(screen.getByLabelText("Unsubscribe link"));
    await user.paste(unsubscribeUrl);
    await user.click(screen.getByRole("button", { name: "Save links" }));
    const dialog = await screen.findByRole("alertdialog");

    // WHEN
    await user.click(within(dialog).getByRole("button", { name: "Save links" }));

    // THEN
    await vi.waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
    expect(bodies).toEqual([{ links: { unsubscribeUrl } }]);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ links: { unsubscribeUrl } }));
  });

  it("given a new contact attribute in an unsubscribe link, when cancelling the warning, then nothing is saved", async () => {
    // GIVEN
    const bodies = capturePatches(() => buildWorkspace());
    const { user } = await renderCard(buildWorkspace());
    await user.click(screen.getByLabelText("One-click unsubscribe"));
    await user.paste("https://app.example.org/u/{contact.attributes.preferenceKey}");
    await user.click(screen.getByRole("button", { name: "Save links" }));
    const dialog = await screen.findByRole("alertdialog");

    // WHEN
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    // THEN
    await vi.waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
    expect(bodies).toEqual([]);
    expect(screen.getByLabelText("One-click unsubscribe")).toHaveValue(
      "https://app.example.org/u/{contact.attributes.preferenceKey}",
    );
  });

  it("given a saved contact attribute link, when changing another part of it, then it saves without asking", async () => {
    // GIVEN
    const saved = "https://app.example.org/u/{contact.attributes.preferenceKey}";
    const next =
      "https://app.example.org/u/{contact.attributes.preferenceKey}?r={token}&ref={message.id}";
    const bodies = capturePatches(() => buildWorkspace({ unsubscribeUrl: next }));
    const { user } = await renderCard(buildWorkspace({ unsubscribeUrl: saved }));
    const input = screen.getByLabelText("Unsubscribe link");

    // WHEN
    await user.clear(input);
    await user.click(input);
    await user.paste(next);
    await user.click(screen.getByRole("button", { name: "Save links" }));

    // THEN
    await vi.waitFor(() => {
      expect(bodies).toEqual([{ links: { unsubscribeUrl: next } }]);
    });
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("given a custom one-click link, when the body unsubscribe link is empty, then it shows the one-click link as its fallback", async () => {
    // WHEN
    await renderCard(buildWorkspace({ oneClickUnsubscribeUrl: "https://links.acme.io/1/{token}" }));

    // THEN
    expect(screen.getByLabelText("Unsubscribe link")).toHaveAttribute(
      "placeholder",
      "https://links.acme.io/1/{token}",
    );
    expect(screen.getAllByText("https://links.acme.io/1/a1b2c3d4e5f6")).toHaveLength(2);
  });

  it("given a custom template, when resetting that link and saving, then it is sent as an empty string", async () => {
    // GIVEN
    const bodies = capturePatches(() => buildWorkspace());
    const { user } = await renderCard(
      buildWorkspace({
        openTrackingUrl: "https://links.acme.io/o/{token}",
        clickTrackingUrl: "https://links.acme.io/c/{token}/{index}",
      }),
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Reset to default: Open tracking" }));
    await user.click(screen.getByRole("button", { name: "Save links" }));

    // THEN
    await vi.waitFor(() => {
      expect(bodies).toEqual([{ links: { openTrackingUrl: "" } }]);
    });
  });

  it("given custom templates, when resetting all and saving, then every custom link is reset", async () => {
    // GIVEN
    const bodies = capturePatches(() => buildWorkspace());
    const { user } = await renderCard(
      buildWorkspace({
        oneClickUnsubscribeUrl: "https://links.acme.io/1/{token}",
        providerFeedbackUrl: "https://links.acme.io/f/{token}",
      }),
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Reset all to default" }));
    await user.click(screen.getByRole("button", { name: "Save links" }));

    // THEN
    await vi.waitFor(() => {
      expect(bodies).toEqual([{ links: { oneClickUnsubscribeUrl: "", providerFeedbackUrl: "" } }]);
    });
    expect(screen.getAllByText("Default")).toHaveLength(5);
  });

  it.each([
    [
      "http://links.acme.io/c/{token}/{index}",
      "Use an https URL. Plain http works only for localhost.",
    ],
    ["https://links.acme.io/c/{token}", "Include {token} and {index}."],
    [
      "https://{token}.acme.io/c/{index}",
      "Put placeholders in the path or query, not in the host name.",
    ],
  ])(
    "given the click template %j, when saving, then it is rejected before sending with %j",
    async (template, message) => {
      // GIVEN
      const bodies = capturePatches(() => buildWorkspace());
      const { user } = await renderCard(buildWorkspace());
      const click = screen.getByLabelText("Click tracking");

      // WHEN
      await user.click(click);
      await user.paste(template);
      await user.click(screen.getByRole("button", { name: "Save links" }));

      // THEN
      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(click).toHaveAttribute("aria-invalid", "true");
      expect(bodies).toEqual([]);
    },
  );

  it("given a missing placeholder, when typing, then the placeholder is marked as missing", async () => {
    // GIVEN
    const { user } = await renderCard(buildWorkspace());

    // WHEN
    await user.click(screen.getByLabelText("Click tracking"));
    await user.paste("https://links.acme.io/c/{token}");

    // THEN
    expect(screen.getByText("missing")).toBeInTheDocument();
  });

  it("given server field errors, when saving, then each maps to its input with a friendly message", async () => {
    // GIVEN
    server.use(
      http.patch(apiUrl(`/api/v1/workspaces/${WORKSPACE_ID}`), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            {
              field: "links.providerFeedbackUrl",
              code: "INSECURE_URL",
              message: "must use https",
            },
            { field: "links.openTrackingUrl", code: "NEW_RULE", message: "is not allowed here" },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = await renderCard(buildWorkspace());

    // WHEN
    await user.click(screen.getByLabelText("Delivery feedback"));
    await user.paste("https://feedback.acme.io/f/{token}");
    await user.click(screen.getByLabelText("Open tracking"));
    await user.paste("https://links.acme.io/o/{token}");
    await user.click(screen.getByRole("button", { name: "Save links" }));

    // THEN
    expect(
      await screen.findByText("Use an https URL. Plain http works only for localhost."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Delivery feedback")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Is not allowed here.")).toBeInTheDocument();
    expect(screen.getByLabelText("Open tracking")).toHaveAttribute("aria-invalid", "true");
  });

  it("given an admin, when the card loads, then the links are read-only with an explanation", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("ADMIN"))));

    // WHEN
    renderWithProviders(
      <EmailLinksCard
        workspace={buildWorkspace({ openTrackingUrl: "https://links.acme.io/o/{token}" })}
        onSaved={vi.fn()}
      />,
    );

    // THEN
    expect(await screen.findByText("Only owners can change email links.")).toBeInTheDocument();
    expect(screen.getByLabelText("Open tracking")).toHaveAttribute("readonly");
    expect(screen.queryByRole("button", { name: "Save links" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reset to default: Open tracking" }),
    ).not.toBeInTheDocument();
  });
});
