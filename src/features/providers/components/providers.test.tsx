import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { DOCS_URL_META_NAME, resetClientRuntimeEnvForTests } from "@/config/runtime-env";
import { apiErrorBody, apiUrl, page, setCsrfCookie } from "@/testing/api";
import { buildProvider, buildMe, buildProviderTypes } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import type { ProviderType } from "../api/providers";

import { ProvidersPage } from "./providers-page";

function mockList(items: unknown[]) {
  server.use(
    http.get(apiUrl("/api/v1/providers"), () => HttpResponse.json(page(items))),
    http.get(apiUrl("/api/v1/providers/types"), () => HttpResponse.json(buildProviderTypes())),
  );
}

describe("ProvidersPage", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given no providers, when creating an SMTP provider, then the provider's settings are sent with typed values", async () => {
    // GIVEN
    mockList([]);
    let body: unknown;
    server.use(
      http.post(apiUrl("/api/v1/providers"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(buildProvider(), { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<ProvidersPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "New provider" }))[0]!);
    await user.click(await screen.findByRole("radio", { name: /SMTP server/ }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.type(screen.getByLabelText("Name"), "Mailpit");
    await user.type(screen.getByLabelText("From email"), "hello@example.com");
    await user.type(screen.getByLabelText(/^Host/), "mailpit");
    await user.clear(screen.getByLabelText(/^Port/));
    await user.type(screen.getByLabelText(/^Port/), "1025");
    await user.selectOptions(screen.getByLabelText(/^Security/), "NONE");
    await user.type(screen.getByLabelText(/^Password/), "s3cret");
    await user.click(screen.getByRole("button", { name: "Create provider" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({
        name: "Mailpit",
        type: "SMTP",
        fromEmail: "hello@example.com",
        settings: { host: "mailpit", port: 1025, security: "NONE", password: "s3cret" },
      });
    });
  });

  it("given the provider picker, when it opens, then each provider is a radio without nested controls and Continue waits for a choice", async () => {
    // GIVEN
    mockList([]);
    const { user } = renderWithProviders(<ProvidersPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "New provider" }))[0]!);
    const radios = await screen.findAllByRole("radio");

    // THEN
    expect(radios).toHaveLength(3);
    for (const radio of radios) {
      expect(radio.querySelector("button, a, input")).toBeNull();
    }
    expect(screen.getByRole("button", { name: "About development-only providers" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("given Amazon SES, when adding a provider, then region needs an explicit choice and SNS setup follows creation", async () => {
    // GIVEN
    mockList([]);
    const [base] = buildProviderTypes();
    if (!base) {
      throw new Error("Missing provider fixture");
    }
    const ses: ProviderType = {
      ...base,
      type: "AWS_SES",
      displayName: "Amazon SES",
      defaultTrackingSource: "PROVIDER",
      settings: [
        {
          name: "region",
          label: "AWS region",
          required: true,
          type: "ENUM",
          allowedValues: ["eu-central-1"],
          secret: false,
          maxLength: 1024,
        },
        {
          name: "accessKeyId",
          label: "Access key ID",
          required: true,
          type: "STRING",
          allowedValues: [],
          secret: true,
          maxLength: 128,
        },
        {
          name: "secretAccessKey",
          label: "Secret access key",
          required: true,
          type: "STRING",
          allowedValues: [],
          secret: true,
          maxLength: 128,
        },
        {
          name: "configurationSet",
          label: "Configuration set",
          required: true,
          type: "STRING",
          allowedValues: [],
          secret: false,
          maxLength: 64,
        },
        {
          name: "topicArn",
          label: "SNS topic ARN",
          required: true,
          type: "STRING",
          allowedValues: [],
          secret: false,
          maxLength: 320,
        },
      ],
    };
    let body: unknown;
    server.use(
      http.get(apiUrl("/api/v1/providers/types"), () => HttpResponse.json([ses])),
      http.post(apiUrl("/api/v1/providers"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          buildProvider({
            type: ses.type,
            trackingSource: "PROVIDER",
            feedback: {
              supported: true,
              configured: true,
              url: "https://api.example.com/api/v1/provider-feedback/tok",
            },
          }),
          { status: 201 },
        );
      }),
    );
    const { user } = renderWithProviders(<ProvidersPage />);

    // WHEN
    const [create] = await screen.findAllByRole("button", { name: "New provider" });
    if (!create) {
      throw new Error("Missing new provider button");
    }
    await user.click(create);
    await user.click(await screen.findByRole("radio", { name: /Amazon SES/ }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    const regionBeforeChoice = screen.getByLabelText<HTMLSelectElement>("AWS region").value;
    await user.selectOptions(screen.getByLabelText("AWS region"), "eu-central-1");
    await user.type(screen.getByLabelText("Name"), "SES");
    await user.type(screen.getByLabelText("From email"), "hello@example.org");
    await user.type(screen.getByLabelText("Access key ID"), "example");
    await user.type(screen.getByLabelText("Secret access key"), "sample");
    await user.type(screen.getByLabelText("Configuration set"), "outbox");
    await user.type(
      screen.getByLabelText("SNS topic ARN"),
      "arn:aws:sns:eu-central-1:123456789012:outbox",
    );
    await user.click(screen.getByRole("button", { name: "Create provider" }));

    // THEN
    expect(regionBeforeChoice).toBe("");
    expect(await screen.findByText("Connect Amazon SNS")).toBeVisible();
    expect(screen.getByText(/Keep it private/)).toBeVisible();
    expect(screen.queryByText(/Anyone with it can post/)).not.toBeInTheDocument();
    expect(body).toMatchObject({
      type: "AWS_SES",
      trackingSource: "PROVIDER",
      settings: { region: "eu-central-1", configurationSet: "outbox" },
    });
  });

  it("given a Brevo provider tracked by Brevo is created, when the server returns the webhook URL, then it is shown once with setup steps and the docs link", async () => {
    // GIVEN
    resetClientRuntimeEnvForTests();
    document.head.innerHTML = `<meta name="${DOCS_URL_META_NAME}" content="https://docs.example.com">`;
    mockList([]);
    let body: unknown;
    server.use(
      http.post(apiUrl("/api/v1/providers"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(
          buildProvider({
            type: "BREVO",
            trackingSource: "PROVIDER",
            feedback: {
              supported: true,
              configured: true,
              url: "https://api.example.com/api/v1/provider-feedback/tok",
            },
          }),
          { status: 201 },
        );
      }),
    );
    const { user } = renderWithProviders(<ProvidersPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "New provider" }))[0]!);
    await user.click(await screen.findByRole("radio", { name: /Brevo/ }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.type(screen.getByLabelText("Name"), "Brevo");
    await user.type(screen.getByLabelText("From email"), "hello@example.com");
    await user.type(screen.getByLabelText(/^API key/), "xkeysib-1");
    await user.selectOptions(screen.getByLabelText("Open and click tracking"), "PROVIDER");
    await user.click(screen.getByRole("button", { name: "Create provider" }));

    // THEN
    expect(await screen.findByTestId("feedback-url")).toHaveTextContent("provider-feedback/tok");
    expect(screen.getByText("Configure the Brevo webhook")).toBeInTheDocument();
    expect(screen.getByText(/Anyone with it can post delivery events/)).toBeVisible();
    expect(screen.getByRole("link", { name: /Full setup guide/ })).toHaveAttribute(
      "href",
      "https://docs.example.com/concepts/providers/brevo/",
    );
    expect(body).toMatchObject({ type: "BREVO", trackingSource: "PROVIDER" });
    document.head.innerHTML = "";
    resetClientRuntimeEnvForTests();
  });

  it.each([
    ["page header", 0],
    ["empty list", 1],
  ])(
    "given no providers, when the first one is created from the %s, then its webhook URL stays visible after the list updates",
    async (_, button) => {
      // GIVEN
      const created = buildProvider({
        type: "BREVO",
        name: "First provider",
        feedback: { supported: true, configured: true },
      });
      const items: unknown[] = [];
      server.use(
        http.get(apiUrl("/api/v1/providers"), () => HttpResponse.json(page(items))),
        http.get(apiUrl("/api/v1/providers/types"), () => HttpResponse.json(buildProviderTypes())),
        http.post(apiUrl("/api/v1/providers"), () => {
          items.push(created);

          return HttpResponse.json(
            {
              ...created,
              feedback: {
                ...created.feedback,
                url: "https://api.example.com/api/v1/provider-feedback/tok",
              },
            },
            { status: 201 },
          );
        }),
      );
      const { user } = renderWithProviders(<ProvidersPage />);
      await screen.findByText("No providers yet");

      // WHEN
      await user.click(screen.getAllByRole("button", { name: "New provider" })[button]!);
      await user.click(await screen.findByRole("radio", { name: /Brevo/ }));
      await user.click(screen.getByRole("button", { name: "Continue" }));
      await user.type(screen.getByLabelText("Name"), "First provider");
      await user.type(screen.getByLabelText("From email"), "hello@example.com");
      await user.type(screen.getByLabelText(/^API key/), "xkeysib-1");
      await user.click(screen.getByRole("button", { name: "Create provider" }));

      // THEN
      expect(await screen.findByText("First provider")).toBeInTheDocument();
      expect(await screen.findByTestId("feedback-url")).toHaveTextContent("provider-feedback/tok");

      // WHEN
      await user.click(screen.getByRole("button", { name: "Done" }));

      // THEN
      expect(screen.queryByTestId("feedback-url")).not.toBeInTheDocument();
    },
  );

  it("given Resend, when adding a provider, then both sending modes explain themselves, the safe one is preselected and the signing secret step follows", async () => {
    // GIVEN
    mockList([]);
    const [base] = buildProviderTypes();
    if (!base) {
      throw new Error("Missing provider fixture");
    }
    const resend: ProviderType = {
      ...base,
      type: "RESEND",
      displayName: "Resend",
      settings: [
        {
          name: "apiKey",
          label: "API key",
          required: true,
          type: "STRING",
          allowedValues: [],
          secret: true,
          maxLength: 512,
        },
        {
          name: "sendingMode",
          label: "Sending mode",
          required: false,
          type: "ENUM",
          allowedValues: ["SINGLE", "BATCH"],
          defaultValue: "SINGLE",
          secret: false,
          maxLength: 1024,
        },
      ],
    };
    let body: unknown;
    server.use(
      http.get(apiUrl("/api/v1/providers/types"), () => HttpResponse.json([resend])),
      http.post(apiUrl("/api/v1/providers"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          buildProvider({
            type: "RESEND",
            feedback: {
              supported: true,
              configured: true,
              url: "https://api.example.com/api/v1/provider-feedback/tok",
            },
          }),
          { status: 201 },
        );
      }),
    );
    const { user } = renderWithProviders(<ProvidersPage />);

    // WHEN
    const [create] = await screen.findAllByRole("button", { name: "New provider" });
    if (!create) {
      throw new Error("Missing new provider button");
    }
    await user.click(create);
    await user.click(await screen.findByRole("radio", { name: /Resend/ }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    const single = screen.getByRole("radio", { name: /One request per email/ });
    const batch = screen.getByRole("radio", { name: /Up to 100 emails per request/ });
    const preselected = single.getAttribute("aria-checked");
    await user.click(batch);
    await user.type(screen.getByLabelText("Name"), "Resend");
    await user.type(screen.getByLabelText("From email"), "hello@example.org");
    await user.type(screen.getByLabelText(/^API key/), "re_example");
    await user.click(screen.getByRole("button", { name: "Create provider" }));

    // THEN
    expect(preselected).toBe("true");
    expect(single).toHaveAccessibleDescription(/about 10 emails per second/);
    expect(batch).toHaveAccessibleDescription(/be sent twice/);
    expect(await screen.findByText("Configure the Resend webhook")).toBeVisible();
    expect(screen.getByText(/paste it as the webhook signing secret/)).toBeVisible();
    expect(body).toMatchObject({ type: "RESEND", settings: { sendingMode: "BATCH" } });
  });

  it("given the SMTP type, when filling the form, then no tracking choice is offered", async () => {
    // GIVEN
    mockList([]);
    const { user } = renderWithProviders(<ProvidersPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "New provider" }))[0]!);
    await user.click(await screen.findByRole("radio", { name: /SMTP/ }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    // THEN
    expect(await screen.findByLabelText("Name")).toBeInTheDocument();
    expect(screen.queryByLabelText("Open and click tracking")).not.toBeInTheDocument();
  });

  it("given a server field error on a setting, when saving, then it is shown on that field", async () => {
    // GIVEN
    mockList([]);
    server.use(
      http.post(apiUrl("/api/v1/providers"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            { field: "settings.host", code: "INVALID", message: "resolves to a private address" },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = renderWithProviders(<ProvidersPage />);

    // WHEN
    await user.click((await screen.findAllByRole("button", { name: "New provider" }))[0]!);
    await user.click(await screen.findByRole("radio", { name: /SMTP server/ }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.type(screen.getByLabelText("Name"), "Local");
    await user.type(screen.getByLabelText("From email"), "hello@example.com");
    await user.type(screen.getByLabelText(/^Host/), "10.0.0.1");
    await user.click(screen.getByRole("button", { name: "Create provider" }));

    // THEN
    expect(await screen.findByText("Resolves to a private address.")).toBeInTheDocument();
  });

  it("given an existing provider with a stored password, when editing the name, then the password is not sent", async () => {
    // GIVEN
    mockList([buildProvider({ configuredSecrets: ["password"], default: false })]);
    let body: unknown;
    server.use(
      http.patch(apiUrl("/api/v1/providers/conn1"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(buildProvider());
      }),
    );
    const { user } = renderWithProviders(<ProvidersPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Edit Mailpit" }));
    const name = await screen.findByLabelText("Name");
    await user.clear(name);
    await user.type(name, "Mailpit 2");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    // THEN
    await vi.waitFor(() => {
      expect(body).toEqual({ name: "Mailpit 2" });
    });
  });

  it("given a non-default provider, when making it default and disabling it, then the API is called", async () => {
    // GIVEN
    mockList([buildProvider({ default: false })]);
    const calls: string[] = [];
    server.use(
      http.post(apiUrl("/api/v1/providers/conn1/default"), () => {
        calls.push("default");

        return HttpResponse.json(buildProvider());
      }),
      http.patch(apiUrl("/api/v1/providers/conn1"), async ({ request }) => {
        calls.push(`patch:${JSON.stringify(await request.json())}`);

        return HttpResponse.json(buildProvider());
      }),
    );
    const { user } = renderWithProviders(<ProvidersPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Make default" }));
    await user.click(screen.getByRole("button", { name: "Disable Mailpit" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Disable" }),
    );

    // THEN
    await vi.waitFor(() => {
      expect(calls).toEqual(["default", 'patch:{"status":"DISABLED"}']);
    });
  });

  it("given a workspace feedback link template, when issuing a new webhook URL, then the URL is shown exactly as the server built it", async () => {
    // GIVEN
    mockList([buildProvider({ type: "BREVO", feedback: { supported: true, configured: true } })]);
    server.use(
      http.post(apiUrl("/api/v1/providers/conn1/feedback-url"), () =>
        HttpResponse.json({ url: "https://links.acme.io/brevo-feedback?token=new" }),
      ),
    );
    const { user } = renderWithProviders(<ProvidersPage />);

    // WHEN
    await user.click(await screen.findByRole("button", { name: "Webhook URL" }));
    await user.click(await screen.findByRole("button", { name: "Issue a new URL" }));

    // THEN
    expect(await screen.findByTestId("feedback-url")).toHaveTextContent(
      /^https:\/\/links\.acme\.io\/brevo-feedback\?token=new$/,
    );
  });

  it("given a viewer, when the page loads, then management actions are hidden", async () => {
    // GIVEN
    mockList([buildProvider()]);
    server.use(http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe("VIEWER"))));

    // WHEN
    renderWithProviders(<ProvidersPage />);

    // THEN
    expect(await screen.findByText("Mailpit")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New provider" })).not.toBeInTheDocument();
  });
});
