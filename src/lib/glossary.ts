/**
 * Short explanations of LibreOutbox concepts, shown in tooltips next to the fields and headings
 * that use them. Keep each entry to one or two sentences.
 */
export const GLOSSARY = {
  audience:
    "A saved filter over your contacts. Campaigns send to everyone who matches when the campaign starts.",
  predicate:
    "Rules that decide who matches: combine conditions with All (every rule) or Any (at least one). Paths such as contact.attributes.plan read contact data.",
  estimate:
    "Matched contacts minus those who unsubscribed or are suppressed. Only eligible contacts receive marketing email.",
  suppression:
    "Addresses that never receive email again: hard bounces, spam complaints, repeated soft bounces and manual blocks. Removing a suppression re-enables the address.",
  softBounce:
    "A temporary delivery failure (mailbox full, server busy). After repeated soft bounces the address is suppressed.",
  reentry:
    "Whether a contact can enter the sequence again: Once (never again), After completion (after the previous run ended) or Concurrent (several runs at the same time).",
  maxLifetime:
    "Runs still active after this duration end as Expired, so contacts never wait forever.",
  correlationKey:
    "An identifier that links related events (for example an order number), so a waiting sequence continues only for the matching event.",
  eventId:
    "Your own unique id for the event. Sending the same id again is ignored, which makes retries safe.",
  idempotencyKey:
    "Repeating a request with the same key returns the original message instead of sending a second email.",
  campaignPacing:
    "Maximum emails per minute for this campaign. Pacing protects your sender reputation and respects provider limits.",
  guardrails:
    "Pause the campaign automatically when the hard-bounce or complaint rate exceeds these limits, once at least the minimum number of emails were submitted.",
  expectedRecipients:
    "Launching requires the current recipient count, so a changed audience never sends to people you did not review.",
  providerRateLimit:
    "Maximum emails per second through this provider, shared by all workers. Leave empty to use the default of the provider type or server.",
  feedbackWebhook:
    "A secret URL the provider calls with deliveries, bounces, complaints, opens and clicks. Unless the provider signs its events, anyone with the URL can post events, so keep it private and rotate it if it leaks.",
  provider:
    "An account at an email provider. Switching providers never changes your templates, contacts or integrations.",
  defaultProvider: "Used by every send that does not choose a provider explicitly.",
  developmentOnly: "Logs emails instead of sending them. Only for local development.",
  scopes:
    "Permissions granted to an API key or MCP client. They are limited by the role of the person who granted them.",
  partial:
    "A reusable snippet (header, footer, button) included with {{> key}}. Templates pin the partial revisions they were published with.",
  layout:
    "A partial that wraps a template's content with {{> @partial-block}}, used as {{#> layout}}...{{/layout}}.",
  partialPinning:
    "Publishing a template pins the current revision of every partial it uses. Later partial edits reach the template only when it is published again.",
  draft:
    "Your working copy. Changes are saved automatically but are not used for sending until you publish.",
  published:
    "The revision used for sending. Sequences, campaigns and the API always send the published revision.",
  variables: "Data paths this template reads, detected by the renderer when the draft was saved.",
  unsubscribeUrl:
    "Marketing templates must link to {{unsubscribeUrl}} (directly or in a partial) so recipients can opt out.",
  templateCategory:
    "Transactional email (receipts, password resets) is always sent. Marketing email respects unsubscribes and needs an unsubscribe link.",
  preheader: "Preview text shown after the subject in most inboxes.",
  mcp: "The Model Context Protocol lets AI assistants such as Claude or ChatGPT work with this workspace on your behalf, with the permissions you grant.",
  loopbackRedirect:
    "The client asked to return to a program on this computer (localhost). Any local program could use this client's name, so only approve if you started the connection yourself.",
  webhookSigning:
    "Requests carry an X-LibreOutbox-Signature header (HMAC-SHA256 of the timestamp and body) so the receiver can verify they come from LibreOutbox.",
  apiKey:
    "API keys authenticate servers and scripts against the REST API. They are not accepted by the MCP endpoint, which uses OAuth.",
  apiKeyPrefix:
    "Keys are stored hashed. Only the prefix is stored readable, so you can recognise a key later.",
  contact: "People you send email to. They are created by the API, by tracked events or by hand.",
  externalId: "Your own ID for this contact, for example the user ID in your application.",
  subscribed:
    "Unsubscribed contacts receive no marketing email. Transactional email is still sent.",
  template:
    "Handlebars emails with reusable partials and layouts. Drafts save automatically; only published revisions are sent.",
  sequence: "Automations started by a tracked event, a schedule or the API.",
  campaign: "One-off marketing sends to an audience, throttled and tracked.",
  event:
    "Things that happen in your application, tracked through the API. Events start sequences and resume waiting ones.",
  webhookEndpoint: "Your HTTP endpoints that sequence WEBHOOK steps call by key.",
  auditLog: "Security-relevant changes such as keys, members, providers and publishing.",
  resourceKey:
    "A stable identifier used by the API and in sequences. It is generated from the name until you edit it.",
  stepKey: "Identifies the step in run history and in branch references.",
  timezone: "Default for schedules and reports.",
  workspaceName: "Usually your company or product. You can add more workspaces later.",
  testSend:
    "Renders the saved draft with the sample data and sends it through the default provider. Test sends are not counted in reports.",
  templateRevisions:
    "Every publish creates an immutable revision. Messages, sequences and campaigns keep the revision they were created with.",
  partialRevisions:
    "Every saved change is a new revision. Published templates keep the revision they pinned.",
  sequenceVersions: "Running contacts stay on the version they started with.",
  triggerCondition:
    "Match: a run starts for the event's contact, if re-entry allows it. No match: no run starts, but a later event can still start one. Once started, a run is not checked again.",
  manualTrigger: "Start runs from the runs page or with POST /api/v1/sequences/{id}/runs.",
  waitForEvent: "Matched for the same contact, and the correlation key if the run has one.",
  mcpClients:
    "Names, logos and addresses are chosen by the app and not verified. In each workspace, access is limited to the current role of the person who connected it.",
} as const;

export type GlossaryTerm = keyof typeof GLOSSARY;
