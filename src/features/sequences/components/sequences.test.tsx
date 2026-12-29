import { fireEvent, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, page, setCsrfCookie } from "@/testing/api";
import { buildMe } from "@/testing/fixtures";
import { routerMock } from "@/testing/next-navigation-mock";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";
import { stubPhoneViewport } from "@/testing/viewport";

import type { Sequence } from "../api/sequences";
import type { SequenceDefinition } from "../lib/definition";
import { contractExample } from "../lib/fixtures";
import { SequenceBuilderPage } from "./sequence-builder-page";
import { SequenceRunsPage } from "./sequence-runs-page";
import { toApiDefinition } from "../lib/api-definition";
import { SequencesPage } from "./sequences-page";

function sequenceWith(definition: SequenceDefinition, overrides: Partial<Sequence> = {}): Sequence {
  return {
    id: "wf1",
    key: "onboarding",
    name: "Onboarding",
    status: "DRAFT",
    definition: toApiDefinition(definition),
    hasUnpublishedChanges: true,
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
    ...overrides,
  };
}

function mockBuilder(sequence: Sequence) {
  const saved: { body?: { name?: string; definition?: SequenceDefinition } } = {};
  server.use(
    http.get(apiUrl("/api/v1/sequences/wf1"), () => HttpResponse.json(sequence)),
    http.patch(apiUrl("/api/v1/sequences/wf1"), async ({ request }) => {
      saved.body = (await request.json()) as typeof saved.body;

      return HttpResponse.json({ ...sequence, ...saved.body });
    }),
    http.get(apiUrl("/api/v1/templates"), () =>
      HttpResponse.json(
        page([
          {
            id: "t1",
            key: "welcome",
            name: "Welcome",
            category: "TRANSACTIONAL",
            publishedRevision: 1,
          },
        ]),
      ),
    ),
    http.get(apiUrl("/api/v1/webhook-endpoints"), () =>
      HttpResponse.json(
        page([{ id: "w1", key: "crm", name: "CRM", url: "https://crm.example.com" }]),
      ),
    ),
    http.get(apiUrl("/api/v1/audiences"), () =>
      HttpResponse.json(page([{ id: "a1", key: "all", name: "Everyone", definition: {} }])),
    ),
  );

  return saved;
}

async function renderBuilder(sequence: Sequence) {
  const saved = mockBuilder(sequence);
  const view = renderWithProviders(<SequenceBuilderPage id="wf1" />);
  await screen.findByRole("heading", { name: sequence.name });
  await screen.findByText(/Save draft/);
  await vi.waitFor(() => {
    expect(screen.getByRole("button", { name: "Delay" })).toBeEnabled();
  });

  return { ...view, saved };
}

describe("SequencesPage", () => {
  it("given the create dialog, when creating an event sequence, then a valid starter definition is posted", async () => {
    // GIVEN
    setCsrfCookie();
    let body: { definition?: SequenceDefinition } = {};
    server.use(
      http.get(apiUrl("/api/v1/sequences"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/sequences"), async ({ request }) => {
        body = (await request.json()) as typeof body;

        return HttpResponse.json(sequenceWith(contractExample()), { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<SequencesPage />);

    // WHEN
    await user.click(
      (await screen.findAllByRole("button", { name: /^(New|Create your first) sequence/ }))[0]!,
    );
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Name"), "Onboarding");
    await user.type(within(dialog).getByLabelText("Key"), "onboarding");
    await user.click(within(dialog).getByRole("button", { name: "Create and open builder" }));
    expect(
      await within(dialog).findByText("Enter the event that starts the sequence."),
    ).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText("Event name"), "user.signed_up");
    await user.click(within(dialog).getByRole("button", { name: "Create and open builder" }));

    // THEN
    await vi.waitFor(() => {
      expect(routerMock.push).toHaveBeenCalledWith("/sequences/wf1");
    });
    expect(body.definition).toMatchObject({
      trigger: { type: "EVENT", event: "user.signed_up" },
      start: "exit",
      reentry: "ONCE",
    });
  });

  it("given sequences, when the page loads, then status and trigger are summarised", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/sequences"), () =>
        HttpResponse.json(
          page([sequenceWith(contractExample(), { status: "ACTIVE", publishedVersion: 3 })]),
        ),
      ),
    );

    // WHEN
    renderWithProviders(<SequencesPage />);

    // THEN
    expect(await screen.findByText("When user.signed_up is tracked")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByText("Active")).toBeInTheDocument();
  });
});

describe("SequenceBuilder", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given the contract example, when the builder opens, then it has no problems and can be published", async () => {
    // GIVEN
    let published = false;
    server.use(
      http.post(apiUrl("/api/v1/sequences/wf1/publish"), () => {
        published = true;

        return HttpResponse.json(
          sequenceWith(contractExample(), {
            status: "ACTIVE",
            publishedVersion: 1,
            hasUnpublishedChanges: false,
          }),
        );
      }),
    );
    const { user } = await renderBuilder(sequenceWith(contractExample()));
    expect(screen.getByText("No problems found in the builder.")).toBeInTheDocument();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Publish" }),
    );

    // THEN
    expect(await screen.findByText("Published v1")).toBeInTheDocument();
    expect(published).toBe(true);
  });

  it("given a new delay step from the palette, when saving, then it is unreachable until connected and saved in the definition", async () => {
    // GIVEN
    const { user, saved } = await renderBuilder(sequenceWith(contractExample()));

    // WHEN
    await user.click(screen.getByRole("button", { name: "Delay" }));

    // THEN
    expect(screen.getByRole("region", { name: "Edit step delay" })).toBeInTheDocument();
    expect(
      screen.getAllByText("This step is never reached from the start step.").length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.steps.delay).toEqual({ type: "DELAY", duration: "P1D" });
    });
    expect(saved.body?.definition?.layout?.delay).toBeDefined();
  });

  it("given a send email step, when choosing a template and renaming it, then the definition uses the new key", async () => {
    // GIVEN
    const { user, saved } = await renderBuilder(sequenceWith(contractExample()));

    // WHEN
    await user.click(screen.getByRole("button", { name: "Send email" }));
    const inspector = screen.getByRole("region", { name: "Edit step send_email" });
    await user.selectOptions(
      within(inspector).getByLabelText("Template"),
      await within(inspector).findByRole("option", { name: "Welcome (welcome)" }),
    );
    const key = within(inspector).getByLabelText("Step key");
    await user.clear(key);
    await user.type(key, "welcome{Enter}");
    expect(within(inspector).getByText("Another step already uses this key.")).toBeInTheDocument();
    await user.clear(key);
    await user.type(key, "second_email{Enter}");
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.steps.second_email).toEqual({
        type: "SEND_EMAIL",
        template: "welcome",
      });
    });
    expect(saved.body?.definition?.steps.send_email).toBeUndefined();
  });

  it("given a step, when deleting it from the inspector, then it disappears from the definition", async () => {
    // GIVEN
    const { user, saved } = await renderBuilder(sequenceWith(contractExample()));

    // WHEN
    await user.click(screen.getByRole("button", { name: "Exit" }));
    await user.click(screen.getByRole("button", { name: "Delete step" }));
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.steps.exit).toBeUndefined();
    });
    expect(Object.keys(saved.body?.definition?.steps ?? {})).toHaveLength(7);
  });

  it("given an event trigger without a name, when fixing it in the trigger form, then the problem disappears", async () => {
    // GIVEN
    const definition = { ...contractExample(), trigger: { type: "EVENT" as const, event: "" } };
    const { user } = await renderBuilder(sequenceWith(definition));

    // WHEN
    await user.click(screen.getByRole("button", { name: /The trigger needs an event name./ }));
    const trigger = screen.getByRole("region", { name: "Edit trigger" });
    await user.type(within(trigger).getByLabelText("Event name"), "order.completed");

    // THEN
    expect(await screen.findByText("No problems found in the builder.")).toBeInTheDocument();
  });

  it("given an event trigger, when adding a condition, then the draft is saved with it", async () => {
    // GIVEN
    const definition = {
      ...contractExample(),
      trigger: { type: "EVENT" as const, event: "user.signed_up" },
    };
    const { user, saved } = await renderBuilder(sequenceWith(definition));
    fireEvent.click(screen.getByLabelText("Event trigger"));
    const trigger = screen.getByRole("region", { name: "Edit trigger" });

    expect(within(trigger).getByText("No conditions: always matches.")).toBeInTheDocument();

    // WHEN
    await user.click(within(trigger).getByRole("button", { name: "Add condition" }));
    await user.selectOptions(within(trigger).getByLabelText("Field"), "contact.subscribed");
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.trigger).toEqual({
        type: "EVENT",
        event: "user.signed_up",
        condition: { path: "contact.subscribed", op: "eq", value: true },
      });
    });
  });

  it("given an event trigger, when opening the condition help, then both outcomes are explained", async () => {
    // GIVEN
    const definition = {
      ...contractExample(),
      trigger: { type: "EVENT" as const, event: "user.signed_up" },
    };
    const { user } = await renderBuilder(sequenceWith(definition));
    fireEvent.click(screen.getByLabelText("Event trigger"));

    // WHEN
    await user.click(screen.getByRole("button", { name: "What happens when it matches or not" }));

    // THEN
    const help = await screen.findByRole("tooltip");
    expect(help).toHaveTextContent("Match: a run starts for the event's contact");
    expect(help).toHaveTextContent("No match: no run starts");
  });

  it("given a trigger condition, when changing something else, then it is kept, and when removing it, then it is gone", async () => {
    // GIVEN
    const condition = { path: "contact.subscribed", op: "eq" as const, value: true };
    const definition = {
      ...contractExample(),
      trigger: { type: "EVENT" as const, event: "user.signed_up", condition },
    };
    const { user, saved } = await renderBuilder(sequenceWith(definition));
    await user.selectOptions(screen.getByLabelText("Re-entry"), "CONCURRENT");
    await user.click(screen.getByRole("button", { name: "Save draft" }));
    await vi.waitFor(() => {
      expect(saved.body?.definition?.trigger).toEqual(definition.trigger);
    });

    // WHEN
    fireEvent.click(screen.getByLabelText("Event trigger"));
    const trigger = screen.getByRole("region", { name: "Edit trigger" });
    await user.click(within(trigger).getByRole("button", { name: "Remove condition" }));
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.trigger).toEqual({ type: "EVENT", event: "user.signed_up" });
    });
  });

  it("given the schedule trigger, when choosing a preset, then the cron is valid", async () => {
    // GIVEN
    const definition = {
      ...contractExample(),
      trigger: { type: "SCHEDULE" as const, cron: "bad", timezone: "UTC" },
    };
    const { user } = await renderBuilder(sequenceWith(definition));

    // WHEN
    await user.click(screen.getByRole("button", { name: /Use 6 fields/ }));
    await user.click(screen.getByRole("button", { name: "Every day at 09:00" }));

    // THEN
    expect(await screen.findByText("No problems found in the builder.")).toBeInTheDocument();
  });

  it("given sequence settings, when changing re-entry and max lifetime, then they are saved", async () => {
    // GIVEN
    const { user, saved } = await renderBuilder(sequenceWith(contractExample()));

    // WHEN
    await user.selectOptions(screen.getByLabelText("Re-entry"), "CONCURRENT");
    const lifetime = screen.getByLabelText("Maximum run lifetime");
    await user.clear(lifetime);
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.reentry).toBe("CONCURRENT");
    });
    expect(saved.body?.definition?.maxLifetime).toBeUndefined();
  });

  it("given sequence settings, when entering a lifetime in days, then it is saved as a duration", async () => {
    // GIVEN
    const { user, saved } = await renderBuilder(sequenceWith(contractExample()));

    // WHEN
    const lifetime = screen.getByLabelText("Maximum run lifetime");
    await user.clear(lifetime);
    await user.type(lifetime, "45");
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.maxLifetime).toBe("P45D");
    });
  });

  it("given server validation errors, when validating, then they are listed and linked to steps", async () => {
    // GIVEN
    server.use(
      http.post(apiUrl("/api/v1/sequences/validate"), () =>
        HttpResponse.json({
          valid: false,
          errors: [
            { path: "steps.welcome.template", message: "Template welcome is not published." },
          ],
        }),
      ),
    );
    const { user } = await renderBuilder(sequenceWith(contractExample()));

    // WHEN
    await user.click(screen.getByRole("button", { name: "Validate" }));
    await user.click(
      await screen.findByRole("button", { name: /Template welcome is not published./ }),
    );

    // THEN
    expect(screen.getByRole("region", { name: "Edit step welcome" })).toBeInTheDocument();
  });

  it("given publish fails validation on the server, when publishing, then the field errors become problems", async () => {
    // GIVEN
    server.use(
      http.post(apiUrl("/api/v1/sequences/wf1/publish"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            { field: "definition.steps.notify.webhook", message: "Unknown webhook crm" },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = await renderBuilder(sequenceWith(contractExample()));

    // WHEN
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Publish" }),
    );

    // THEN
    expect(await screen.findByText("Unknown webhook crm")).toBeInTheDocument();
  });

  it("given an active sequence, when pausing, then the pause endpoint is called", async () => {
    // GIVEN
    const paused = sequenceWith(contractExample(), { status: "PAUSED", publishedVersion: 1 });
    const { user } = await renderBuilder(
      sequenceWith(contractExample(), {
        status: "ACTIVE",
        publishedVersion: 1,
        hasUnpublishedChanges: false,
      }),
    );
    server.use(
      http.post(apiUrl("/api/v1/sequences/wf1/pause"), () => HttpResponse.json(paused)),
      http.get(apiUrl("/api/v1/sequences/wf1"), () => HttpResponse.json(paused)),
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Pause" }));

    // THEN
    expect(await screen.findByRole("button", { name: "Resume" })).toBeInTheDocument();
  });

  it("given the step forms, when adding each remaining step type, then their fields are editable", async () => {
    // GIVEN
    const { user, saved } = await renderBuilder(sequenceWith(contractExample()));

    // WHEN
    await user.click(screen.getByRole("button", { name: "Wait for event" }));
    await user.type(screen.getByLabelText("Event name"), "invoice.paid");
    await user.click(screen.getByRole("button", { name: "Webhook" }));
    await user.selectOptions(
      screen.getByLabelText("Endpoint"),
      await screen.findByRole("option", { name: "CRM (crm)" }),
    );
    await user.selectOptions(screen.getByLabelText("Method"), "PUT");
    await user.click(screen.getByRole("button", { name: "Update contact" }));
    await user.selectOptions(screen.getByLabelText("Marketing subscription"), "false");
    await user.click(screen.getByRole("button", { name: "Add attribute" }));
    await user.type(screen.getByLabelText("Key 1"), "stage");
    await user.type(screen.getByLabelText("Value 1"), "churned");
    await user.click(screen.getByRole("button", { name: "Condition" }));
    await user.click(screen.getByRole("button", { name: "Add condition" }));
    await user.selectOptions(screen.getByLabelText("Field"), "event.name");
    await user.type(screen.getByLabelText("Value"), "x");
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.steps).toMatchObject({
        wait_for_event: { type: "WAIT_FOR_EVENT", event: "invoice.paid", timeout: "P7D" },
        webhook: { type: "WEBHOOK", webhook: "crm", method: "PUT" },
        update_contact: {
          type: "UPDATE_CONTACT",
          attributes: { stage: "churned" },
          subscribed: false,
        },
        condition: { type: "CONDITION", condition: { path: "event.name", op: "eq", value: "x" } },
      });
    });
  });

  it("given a new step, when choosing its branch in the inspector, then it is connected without dragging", async () => {
    // GIVEN
    const { user, saved } = await renderBuilder(sequenceWith(contractExample()));
    await user.click(screen.getByRole("button", { name: "Delay" }));
    const inspector = screen.getByRole("region", { name: "Edit step delay" });

    // WHEN
    await user.selectOptions(within(inspector).getByLabelText("next"), "end");
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.steps.delay).toEqual({
        type: "DELAY",
        duration: "P1D",
        next: "end",
      });
    });
  });

  it("given a phone, when the builder opens, then the steps are a list in reading order instead of a canvas", async () => {
    // GIVEN
    stubPhoneViewport();
    mockBuilder(sequenceWith(contractExample()));

    // WHEN
    renderWithProviders(<SequenceBuilderPage id="wf1" />);
    const list = await screen.findByRole("region", { name: "Sequence steps" });

    // THEN
    expect(screen.queryByLabelText("Sequence canvas")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Auto layout" })).not.toBeInTheDocument();
    const entries = within(list).getAllByRole("listitem");
    expect(entries.map((entry) => entry.querySelector(".font-mono")?.textContent)).toEqual([
      "event",
      "welcome",
      "wait",
      "check",
      "end",
      "nudge",
      "thanks",
      "notify",
    ]);
  });

  it("given a phone, when adding a step and connecting the trigger to it, then the sheet edits it and the definition is saved", async () => {
    // GIVEN
    stubPhoneViewport();
    const saved = mockBuilder(sequenceWith({ ...contractExample(), start: null, steps: {} }));
    const { user } = renderWithProviders(<SequenceBuilderPage id="wf1" />);
    const addStep = await screen.findByRole("button", { name: "Add step" });

    // WHEN
    await user.click(addStep);
    await user.click(await screen.findByRole("menuitem", { name: "Exit" }));
    const sheet = await screen.findByRole("dialog", { name: "Edit step exit" });
    await user.click(within(sheet).getByRole("button", { name: "Done" }));
    await user.click(screen.getByRole("button", { name: /Save draft/ }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.start).toBe("exit");
    });
    expect(saved.body?.definition?.steps.exit).toEqual({ type: "EXIT", reason: "done" });
  });

  it("given a phone, when tapping the trigger and choosing the first step, then the start changes", async () => {
    // GIVEN
    stubPhoneViewport();
    const saved = mockBuilder(sequenceWith(contractExample()));
    const { user } = renderWithProviders(<SequenceBuilderPage id="wf1" />);
    const list = await screen.findByRole("region", { name: "Sequence steps" });
    await within(list).findByRole("button", { name: "Add step" });

    // WHEN
    await user.click(within(list).getByRole("button", { name: /Trigger/ }));
    const sheet = await screen.findByRole("dialog", { name: "Edit trigger" });
    await user.selectOptions(within(sheet).getByLabelText("First step"), "wait");
    await user.click(within(sheet).getByRole("button", { name: "Done" }));
    await user.click(screen.getByRole("button", { name: /Save draft/ }));

    // THEN
    await vi.waitFor(() => {
      expect(saved.body?.definition?.start).toBe("wait");
    });
  });

  it("given a viewer, when opening the builder, then editing actions are not available", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("VIEWER"))));
    mockBuilder(sequenceWith(contractExample()));

    // WHEN
    renderWithProviders(<SequenceBuilderPage id="wf1" />);

    // THEN
    expect(await screen.findByRole("heading", { name: "Onboarding" })).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(screen.getByRole("button", { name: "Delay" })).toBeDisabled();
    });
    expect(screen.queryByRole("button", { name: "Save draft" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publish" })).not.toBeInTheDocument();
  });
});

describe("SequenceRunsPage", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given an exited and an erased run, when listing, then the exit reads as completed and contacts are named", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/sequences/wf1"), () =>
        HttpResponse.json(sequenceWith(contractExample(), { status: "ACTIVE" })),
      ),
      http.get(apiUrl("/api/v1/sequences/wf1/stats"), () => HttpResponse.json({})),
      http.get(apiUrl("/api/v1/sequences/wf1/runs"), () =>
        HttpResponse.json(
          page([
            {
              id: "run1",
              sequenceId: "wf1",
              version: 1,
              contactId: "c1",
              contactEmail: "ada@example.com",
              status: "EXITED",
              currentStep: "end",
              startedAt: "2026-11-27T00:00:00Z",
            },
            {
              id: "run2",
              sequenceId: "wf1",
              version: 1,
              status: "COMPLETED",
              startedAt: "2026-11-26T00:00:00Z",
            },
          ]),
        ),
      ),
    );

    // WHEN
    renderWithProviders(<SequenceRunsPage id="wf1" />);

    // THEN
    const table = within(await screen.findByRole("table"));
    expect(await table.findByText("Completed at exit")).toBeInTheDocument();
    expect(table.getByRole("link", { name: "ada@example.com" })).toHaveAttribute(
      "href",
      "/contacts/c1",
    );
    expect(table.getByText("Erased contact")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open builder" })).not.toBeInTheDocument();
  });

  it("given runs, when opening one and cancelling it, then the run is cancelled", async () => {
    // GIVEN
    const run = {
      id: "run1",
      sequenceId: "wf1",
      contactId: "c1",
      status: "WAITING",
      currentStep: "wait",
      wakeAt: "2026-11-30T00:00:00Z",
      startedAt: "2026-11-27T00:00:00Z",
    };
    server.use(
      http.get(apiUrl("/api/v1/sequences/wf1"), () =>
        HttpResponse.json(sequenceWith(contractExample(), { status: "ACTIVE" })),
      ),
      http.get(apiUrl("/api/v1/sequences/wf1/stats"), () =>
        HttpResponse.json({ active: 3, completed: 10, note: "x" }),
      ),
      http.get(apiUrl("/api/v1/sequences/wf1/runs"), () => HttpResponse.json(page([run]))),
      http.get(apiUrl("/api/v1/sequence-runs/run1"), () =>
        HttpResponse.json({
          ...run,
          steps: [
            { step: "welcome", type: "SEND_EMAIL", outcome: "SENT", at: "2026-11-27T00:00:00Z" },
          ],
        }),
      ),
      http.post(apiUrl("/api/v1/sequence-runs/run1/cancel"), () =>
        HttpResponse.json({ ...run, status: "CANCELLED", steps: [] }),
      ),
    );
    const { user } = renderWithProviders(<SequenceRunsPage id="wf1" />);

    // WHEN
    await user.click(await within(await screen.findByRole("table")).findByText("Waiting"));
    const sheet = await screen.findByRole("dialog");
    expect(await within(sheet).findByText("welcome")).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "Cancel run" }));
    await user.click(
      await within(await screen.findByRole("alertdialog")).findByRole("button", {
        name: "Cancel run",
      }),
    );

    // THEN
    expect(await within(sheet).findByText("Cancelled")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
  });

  it("given a manual sequence, when starting a run, then the contact and data are posted", async () => {
    // GIVEN
    let body: unknown;
    const manual = { ...contractExample(), trigger: { type: "MANUAL" as const } };
    server.use(
      http.get(apiUrl("/api/v1/sequences/wf1"), () =>
        HttpResponse.json(sequenceWith(manual, { status: "ACTIVE" })),
      ),
      http.get(apiUrl("/api/v1/sequences/wf1/stats"), () => HttpResponse.json({})),
      http.get(apiUrl("/api/v1/sequences/wf1/runs"), () => HttpResponse.json(page([]))),
      http.post(apiUrl("/api/v1/sequences/wf1/runs"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ id: "run2" }, { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<SequenceRunsPage id="wf1" />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Start run" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Contact"), "ada@example.com");
    await user.click(within(dialog).getByRole("button", { name: "Start run" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({ contact: { email: "ada@example.com" }, data: {} });
    });
  });
});
