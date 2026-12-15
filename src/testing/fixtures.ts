import type { Schema } from "@/lib/api/openapi";
import type { Me } from "@/lib/auth/session-schema";
import type { Role } from "@/lib/auth/permissions";

export const WORKSPACE_ID = "11111111-1111-4111-8111-111111111111";
export const OTHER_WORKSPACE_ID = "22222222-2222-4222-8222-222222222222";

export function buildMe(role: Role = "OWNER", overrides: Partial<Me> = {}): Me {
  return {
    user: { id: "u-1", email: "ada@example.com", displayName: "Ada Lovelace" },
    workspaces: [
      { id: WORKSPACE_ID, name: "Acme", slug: "acme", role },
      { id: OTHER_WORKSPACE_ID, name: "Side project", slug: "side-project", role: "VIEWER" },
    ],
    ...overrides,
  };
}

const CREATED = "2026-11-01T00:00:00Z";

export function buildCampaign(overrides: Partial<Schema<"CampaignResponse">> = {}) {
  return {
    id: "cmp1",
    name: "November newsletter",
    status: "DRAFT",
    templateId: "t1",
    templateKey: "newsletter",
    audienceId: "a1",
    data: {},
    maxSendsPerMinute: 60,
    guardrails: { maxHardBounceRate: 0.05, maxComplaintRate: 0.003, minimumSubmitted: 100 },
    capturedRecipients: 0,
    audienceCaptured: false,
    createdAt: CREATED,
    updatedAt: CREATED,
    ...overrides,
  } satisfies Schema<"CampaignResponse">;
}

export function buildCampaignReport(overrides: Partial<Schema<"CampaignReportResponse">> = {}) {
  return {
    campaignId: "cmp1",
    status: "SENDING",
    expectedRecipients: 100,
    recipients: 100,
    pending: 0,
    queued: 0,
    sent: 100,
    failed: 0,
    skipped: 0,
    cancelled: 0,
    submitted: 100,
    delivered: 95,
    opened: 40,
    clicked: 10,
    bounced: 5,
    complained: 0,
    unsubscribed: 1,
    rates: {
      deliveredPerSubmitted: 0.95,
      bouncedPerSubmitted: 0.05,
      complainedPerSubmitted: 0,
      openedPerDelivered: 40 / 95,
      clickedPerDelivered: 10 / 95,
      clickedPerOpened: 0.25,
      unsubscribedPerDelivered: 1 / 95,
    },
    ...overrides,
  } satisfies Schema<"CampaignReportResponse">;
}

export function buildAudience(overrides: Partial<Schema<"AudienceResponse">> = {}) {
  return {
    id: "a1",
    key: "pro",
    name: "Pro customers",
    description: "Paying users",
    definition: {},
    createdAt: CREATED,
    updatedAt: "2026-11-02T00:00:00Z",
    ...overrides,
  } satisfies Schema<"AudienceResponse">;
}

export function buildTemplate(overrides: Partial<Schema<"TemplateResponse">> = {}) {
  return {
    id: "t1",
    key: "welcome",
    name: "Welcome",
    category: "TRANSACTIONAL",
    subject: 'Welcome, {{default contact.attributes.firstName "there"}}!',
    html: "<p>Hello {{contact.email}}</p>",
    hasUnpublishedChanges: true,
    variables: ["contact.email", "contact.attributes.firstName"],
    partials: [],
    createdAt: CREATED,
    updatedAt: CREATED,
    ...overrides,
  } satisfies Schema<"TemplateResponse">;
}

export function buildPartial(overrides: Partial<Schema<"PartialResponse">> = {}) {
  return {
    id: "p1",
    key: "footer",
    name: "Footer",
    content: '<p>Unsubscribe: <a href="{{unsubscribeUrl}}">here</a></p>',
    revision: 1,
    revisionId: "pr1",
    variables: ["unsubscribeUrl"],
    partials: [],
    usedBy: [],
    createdAt: CREATED,
    updatedAt: CREATED,
    ...overrides,
  } satisfies Schema<"PartialResponse">;
}

export function buildProvider(overrides: Partial<Schema<"ProviderResponse">> = {}) {
  return {
    id: "conn1",
    name: "Mailpit",
    type: "SMTP",
    fromEmail: "hello@example.com",
    fromName: "Example",
    smtp: { host: "mailpit", port: 1025, security: "NONE", passwordConfigured: false },
    settings: { host: "mailpit", port: 1025, security: "NONE" },
    configuredSecrets: [],
    feedback: { supported: false, configured: false },
    trackingSource: "LIBREOUTBOX",
    default: true,
    status: "ACTIVE",
    createdAt: CREATED,
    updatedAt: CREATED,
    ...overrides,
  } satisfies Schema<"ProviderResponse">;
}

export function buildMessage(overrides: Partial<Schema<"MessageDetailResponse">> = {}) {
  return {
    id: "m1",
    status: "SENT",
    contactId: "c1",
    recipient: "ada@example.com",
    template: "welcome",
    templateId: "t1",
    templateRevisionId: "tr1",
    category: "TRANSACTIONAL",
    subject: "Welcome",
    origin: "API",
    attempts: 1,
    openTracking: "LIBREOUTBOX",
    clickTracking: "NONE",
    sentAt: "2026-11-27T10:00:01Z",
    createdAt: "2026-11-27T10:00:00Z",
    updatedAt: "2026-11-27T10:00:01Z",
    deliveryAttempts: [],
    events: [],
    ...overrides,
  } satisfies Schema<"MessageDetailResponse">;
}

export function buildMessagePreview(
  overrides: Partial<Schema<"MessagePreviewResponse">> = {},
): Schema<"MessagePreviewResponse"> {
  return {
    messageId: "m1",
    templateKey: "welcome",
    templateRevisionId: "tr1",
    subject: "Welcome!",
    html: '<p>Hi Ada</p><a href="https://example.com/start" target="_self">Get started</a>',
    text: "Hi Ada\n\nGet started: https://example.com/start",
    links: [{ url: "https://example.com/start", possiblyOneTime: false }],
    ...overrides,
  };
}

export function buildProviderTypes(): Schema<"ProviderTypeResponse">[] {
  return [
    {
      type: "BREVO",
      displayName: "Brevo",
      developmentOnly: false,
      deliveryFeedback: true,
      defaultTrackingSource: "LIBREOUTBOX",
      engagementFeedback: true,
      feedbackSupported: true,
      settings: [
        {
          name: "apiKey",
          label: "API key",
          type: "STRING",
          required: true,
          secret: true,
          maxLength: 512,
          allowedValues: [],
          description: "A Brevo API v3 key.",
        },
        {
          name: "webhookToken",
          label: "Webhook token",
          type: "STRING",
          required: false,
          secret: true,
          maxLength: 512,
          allowedValues: [],
        },
        {
          name: "sandbox",
          label: "Sandbox",
          type: "BOOLEAN",
          required: false,
          secret: false,
          maxLength: 1024,
          allowedValues: [],
          defaultValue: false,
        },
      ],
    },
    {
      type: "CONSOLE",
      displayName: "Console (development)",
      developmentOnly: true,
      deliveryFeedback: false,
      defaultTrackingSource: "LIBREOUTBOX",
      engagementFeedback: false,
      feedbackSupported: false,
      settings: [],
    },
    {
      type: "SMTP",
      displayName: "SMTP server",
      developmentOnly: false,
      deliveryFeedback: false,
      defaultTrackingSource: "LIBREOUTBOX",
      engagementFeedback: false,
      feedbackSupported: false,
      settings: [
        {
          name: "host",
          label: "Host",
          type: "HOSTNAME",
          required: true,
          secret: false,
          maxLength: 253,
          allowedValues: [],
        },
        {
          name: "port",
          label: "Port",
          type: "INTEGER",
          required: true,
          secret: false,
          maxLength: 1024,
          min: 1,
          max: 65535,
          allowedValues: [],
          defaultValue: 587,
        },
        {
          name: "security",
          label: "Security",
          type: "ENUM",
          required: true,
          secret: false,
          maxLength: 1024,
          allowedValues: ["STARTTLS", "TLS", "NONE"],
          defaultValue: "STARTTLS",
        },
        {
          name: "username",
          label: "User name",
          type: "STRING",
          required: false,
          secret: false,
          maxLength: 320,
          allowedValues: [],
        },
        {
          name: "password",
          label: "Password",
          type: "STRING",
          required: false,
          secret: true,
          maxLength: 512,
          allowedValues: [],
        },
      ],
    },
  ];
}

export function buildContact(overrides: Partial<Schema<"ContactResponse">> = {}) {
  return {
    id: "c1",
    email: "ada@example.com",
    externalId: "user-1",
    subscribed: true,
    status: "ACTIVE",
    attributes: { firstName: "Ada" },
    createdAt: CREATED,
    updatedAt: CREATED,
    ...overrides,
  } satisfies Schema<"ContactResponse">;
}

/** The variables endpoint's answer for the sample contact and no saved data. */
export function buildTemplateVariables(
  overrides: Partial<Schema<"TemplateVariablesResponse">> = {},
) {
  return {
    variables: [
      { path: "contact", type: "object" },
      { path: "contact.id", type: "string" },
      { path: "contact.email", type: "string" },
      { path: "contact.attributes", type: "object" },
      { path: "data", type: "object" },
      { path: "workspace", type: "object" },
      { path: "workspace.name", type: "string" },
      { path: "unsubscribeUrl", type: "string" },
    ],
    truncated: false,
    ...overrides,
  } satisfies Schema<"TemplateVariablesResponse">;
}

export const LINK_DEFAULTS: Schema<"EmailLinkDefaultsResponse"> = {
  oneClickUnsubscribeUrl: "https://api.example.com/api/u/{token}",
  unsubscribeUrl: "https://api.example.com/api/u/{token}",
  openTrackingUrl: "https://api.example.com/api/t/o/{token}",
  clickTrackingUrl: "https://api.example.com/api/t/c/{token}/{index}",
  providerFeedbackUrl: "https://api.example.com/api/v1/provider-feedback/{token}",
};

/** The fixture workspace as `GET /api/v1/workspaces/{id}` returns it (default links). */
export function buildWorkspace(
  overrides: Partial<Schema<"WorkspaceResponse">> = {},
): Schema<"WorkspaceResponse"> {
  return {
    id: WORKSPACE_ID,
    name: "Acme",
    slug: "acme",
    timezone: "UTC",
    role: "OWNER",
    createdAt: "2026-01-01T00:00:00Z",
    tracking: {
      marketingOpens: true,
      marketingClicks: true,
      transactionalOpens: true,
      transactionalClicks: false,
    },
    links: {},
    linkDefaults: LINK_DEFAULTS,
    ...overrides,
  };
}
