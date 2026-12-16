import { buildProvider, buildProviderTypes } from "@/testing/fixtures";

import type { ProviderType } from "../api/providers";
import {
  providerFormSchema,
  toProviderFormValues,
  toCreateInput,
  toUpdateInput,
} from "./provider-settings";

const [BREVO, , SMTP] = buildProviderTypes() as [ProviderType, ProviderType, ProviderType];

function values(overrides: Partial<ReturnType<typeof toProviderFormValues>> = {}) {
  return {
    ...toProviderFormValues(SMTP),
    name: "Mailpit",
    fromEmail: "hello@example.com",
    ...overrides,
  };
}

describe("provider settings", () => {
  it("given an SES provider, when opening the form, then the type default applies only to new connections", () => {
    // GIVEN
    const ses: ProviderType = {
      ...BREVO,
      type: "AWS_SES",
      displayName: "Amazon SES",
      defaultTrackingSource: "PROVIDER",
      settings: ["accessKeyId", "secretAccessKey"].map((name) => ({
        name,
        label: name,
        type: "STRING",
        required: true,
        secret: true,
        maxLength: 128,
        allowedValues: [],
      })),
    };
    const stored = buildProvider({
      type: ses.type,
      trackingSource: "LIBREOUTBOX",
      configuredSecrets: ["accessKeyId", "secretAccessKey"],
      settings: {},
    });

    // WHEN
    const form = toProviderFormValues(ses, stored);

    // THEN
    expect(toProviderFormValues(ses).trackingSource).toBe("PROVIDER");
    expect(form.trackingSource).toBe("LIBREOUTBOX");
    expect(providerFormSchema(ses, stored).safeParse(form).success).toBe(true);
    expect(toUpdateInput(ses, stored, form)).toEqual({});
  });

  it("given a new SMTP provider, when building the form, then defaults come from the provider", () => {
    // WHEN
    const form = toProviderFormValues(SMTP);

    // THEN
    expect(form.settings).toEqual({
      host: "",
      port: "587",
      security: "STARTTLS",
      username: "",
      password: "",
    });
  });

  it.each([
    [{ host: "", port: "25", security: "NONE" }, "settings.host"],
    [{ host: "mail", port: "70000", security: "NONE" }, "settings.port"],
    [{ host: "mail", port: "2.5", security: "NONE" }, "settings.port"],
    [{ host: "mail", port: "25", security: "SSL" }, "settings.security"],
  ])("given settings %j, when validating, then %s is invalid", (settings, path) => {
    // WHEN
    const result = providerFormSchema(SMTP).safeParse(
      values({ settings: { ...settings, username: "", password: "" } }),
    );

    // THEN
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toContain(path);
  });

  it("given a required secret already stored, when editing without retyping it, then the form is valid", () => {
    // GIVEN
    const provider = buildProvider({
      type: "BREVO",
      configuredSecrets: ["apiKey"],
      settings: { sandbox: false },
    });

    // WHEN
    const result = providerFormSchema(BREVO, provider).safeParse({
      ...toProviderFormValues(BREVO, provider),
    });

    // THEN
    expect(result.success).toBe(true);
  });

  it("given a filled form, when creating, then typed settings, the rate limit and empty optional fields are handled", () => {
    // WHEN
    const input = toCreateInput(
      SMTP,
      values({
        maxSendsPerSecond: "50",
        settings: { host: "mailpit", port: "1025", security: "NONE", username: "", password: "" },
      }),
    );

    // THEN
    expect(input).toEqual({
      name: "Mailpit",
      type: "SMTP",
      fromEmail: "hello@example.com",
      maxSendsPerSecond: 50,
      settings: { host: "mailpit", port: 1025, security: "NONE" },
    });
  });

  it("given an edit, when building the update, then only changes are sent, secrets are kept or cleared, and an emptied rate limit returns to the default", () => {
    // GIVEN
    const provider = buildProvider({
      maxSendsPerSecond: 20,
      configuredSecrets: ["password"],
      settings: { host: "mailpit", port: 1025, security: "NONE", username: "ada" },
    });
    const form = toProviderFormValues(SMTP, provider);

    // WHEN
    const update = toUpdateInput(SMTP, provider, {
      ...form,
      maxSendsPerSecond: "",
      settings: { ...form.settings, port: "2525", username: "" },
      clearSecrets: { password: true },
    });

    // THEN
    expect(update).toEqual({
      maxSendsPerSecond: 0,
      settings: { port: 2525, username: null, password: "" },
    });
  });

  it("given a new secret value, when updating, then it replaces the stored one", () => {
    // GIVEN
    const provider = buildProvider({
      type: "BREVO",
      configuredSecrets: ["apiKey"],
      settings: { sandbox: false },
    });
    const form = toProviderFormValues(BREVO, provider);

    // WHEN
    const update = toUpdateInput(BREVO, provider, {
      ...form,
      settings: { ...form.settings, apiKey: "xkeysib-new", sandbox: true },
    });

    // THEN
    expect(update).toEqual({ settings: { apiKey: "xkeysib-new", sandbox: true } });
  });

  it.each([
    ["BREVO", "PROVIDER", { trackingSource: "PROVIDER" }],
    ["BREVO", "LIBREOUTBOX", { trackingSource: "LIBREOUTBOX" }],
    ["SMTP", "LIBREOUTBOX", {}],
  ] as const)(
    "given a %s provider tracked by %s, when creating, then the tracking source is sent only for types that report engagement",
    (type, trackingSource, expected) => {
      // GIVEN
      const providerType = type === "BREVO" ? BREVO : SMTP;

      // WHEN
      const input = toCreateInput(providerType, {
        ...toProviderFormValues(providerType),
        name: "P",
        fromEmail: "hello@example.com",
        trackingSource,
      });

      // THEN
      expect(input).toMatchObject(expected);
      expect("trackingSource" in input).toBe(Object.keys(expected).length > 0);
    },
  );

  it("given a provider tracked by LibreOutbox, when switching to the provider, then only the tracking source is updated", () => {
    // GIVEN
    const provider = buildProvider({
      type: "BREVO",
      configuredSecrets: ["apiKey"],
      settings: { sandbox: false },
    });
    const form = toProviderFormValues(BREVO, provider);

    // WHEN
    const update = toUpdateInput(BREVO, provider, { ...form, trackingSource: "PROVIDER" });

    // THEN
    expect(form.trackingSource).toBe("LIBREOUTBOX");
    expect(update).toEqual({ trackingSource: "PROVIDER" });
  });

  it("given a type without engagement feedback, when validating provider tracking, then it is rejected", () => {
    // WHEN
    const result = providerFormSchema(SMTP).safeParse({
      ...values({ settings: { host: "mailpit", port: "1025", security: "NONE" } }),
      trackingSource: "PROVIDER",
    });

    // THEN
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toContain("trackingSource");
  });
});
