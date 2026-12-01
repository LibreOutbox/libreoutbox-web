import { createHash, randomBytes } from "node:crypto";

import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

/**
 * Main dashboard flows against the real server, renderer and Mailpit. The tests run in order and
 * share one browser context (the owner's session), like a person setting up a fresh installation.
 */
const API = process.env.E2E_API_URL ?? "http://localhost:8080";
const MAILPIT = process.env.E2E_MAILPIT_URL ?? "http://mailpit:8025";
const OWNER = {
  name: "Ada Owner",
  email: "owner@example.com",
  password: "correct horse battery staple",
};

/** Unique suffix so the suite can run again against a kept stack (E2E_KEEP=1). */
const RUN = Date.now().toString(36);

test.describe.configure({ mode: "serial" });

let page: Page;

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
});

test.afterAll(async () => {
  await page.close();
});

async function mailpitMessages(request: APIRequestContext, to: string) {
  const response = await request.get(
    `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`,
  );
  const body = (await response.json()) as { messages: { Subject: string }[] };

  return body.messages;
}

async function typeInCodeEditor(target: Page, label: string, text: string) {
  const editor = target.getByRole("textbox", { name: label });
  await editor.click();
  await target.keyboard.press("ControlOrMeta+A");
  await target.keyboard.press("Delete");
  await target.keyboard.type(text, { delay: 15 });
}

/** The `XSRF-TOKEN` cookie the server issued to this browser. */
async function csrfCookie(target: Page) {
  const cookies = await target.context().cookies();

  return cookies.find((cookie) => cookie.name === "XSRF-TOKEN")?.value;
}

/** The CSRF token of the current session, captured after signing in. */
let sessionCsrfToken: string | undefined;

async function signIn() {
  await page.getByLabel("Email", { exact: true }).fill(OWNER.email);
  await page.getByLabel("Password", { exact: true }).fill(OWNER.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
}

test("first-run setup with the code from the server log", async ({ request }) => {
  const status = (await (await request.get(`${API}/api/v1/setup/status`)).json()) as {
    setupRequired: boolean;
  };
  await page.goto(status.setupRequired ? "/setup" : "/login");

  if (!status.setupRequired) {
    // The stack was kept from an earlier run (E2E_KEEP=1): setup is already complete.
    await signIn();

    return;
  }

  const code = process.env.E2E_SETUP_CODE;
  expect(code, "E2E_SETUP_CODE must be set (run through scripts/e2e.sh)").toBeTruthy();
  await expect(page.getByText("Where is the setup code?")).toBeVisible();

  await page.getByLabel("Setup code", { exact: true }).fill(code ?? "");
  await page.getByLabel("Your name", { exact: true }).fill(OWNER.name);
  await page.getByLabel("Email", { exact: true }).fill(OWNER.email);
  await page.getByLabel("Password", { exact: true }).fill(OWNER.password);
  await page.getByLabel("Confirm password", { exact: true }).fill(OWNER.password);
  await page.getByLabel("Workspace name", { exact: true }).fill("Acme");
  await page.getByRole("button", { name: "Create owner account", exact: true }).click();

  await expect(page).toHaveURL(/\/$/);
});

test("sign out and sign in again, with a new CSRF token for each session", async () => {
  const setupToken = await csrfCookie(page);

  await page.getByRole("button", { name: "Account menu", exact: true }).click();
  await page.getByRole("menuitem", { name: /Sign out/ }).click();
  await expect(page).toHaveURL(/\/login/);
  const signedOutToken = await csrfCookie(page);
  await signIn();
  sessionCsrfToken = await csrfCookie(page);

  expect(setupToken).toBeTruthy();
  expect(signedOutToken).not.toBe(setupToken);
  expect(sessionCsrfToken).toBeTruthy();
  expect(sessionCsrfToken).not.toBe(signedOutToken);
});

test("create an SMTP provider for Mailpit and test it, keeping the session's CSRF token", async () => {
  const csrfRejections: string[] = [];
  const recordRejection = (response: { status: () => number; url: () => string }) => {
    if (response.status() === 403) {
      csrfRejections.push(response.url());
    }
  };
  page.on("response", recordRejection);
  await page.goto("/providers");
  await page.getByRole("button", { name: "New provider", exact: true }).first().click();
  // The whole card is the radio's label, as for a user clicking it.
  await page.getByText("SMTP server", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /SMTP server/ })).toBeChecked();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Mailpit");
  await page.getByLabel("From email", { exact: true }).fill("hello@example.com");
  await page.getByLabel(/^Host/).fill("mailpit");
  await page.getByLabel(/^Port/).fill("1025");
  await page.getByLabel(/^Security/).selectOption("NONE");
  await page.getByRole("button", { name: "Create provider", exact: true }).click();

  await expect(
    page.getByRole("button", { name: "Edit Mailpit", exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Send test", exact: true }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Send test", exact: true }).click();
  await expect(page.getByText(/Test passed/).first()).toBeVisible();

  page.off("response", recordRejection);
  expect(csrfRejections).toEqual([]);
  expect(await csrfCookie(page)).toBe(sessionCsrfToken);
});

test("create a partial and a template with a live preview, then publish it", async () => {
  await page.goto("/templates?tab=partials");
  await page
    .getByRole("button", { name: /Create a partial or layout|New partial/ })
    .first()
    .click();
  await page.getByRole("dialog").getByLabel("Name", { exact: true }).fill(`footer-${RUN}`);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Create and edit", exact: true })
    .click();
  await expect(page).toHaveURL(/\/templates\/partials\//);
  await expect(page.getByText("How to use it")).toBeVisible();

  await page.goto("/templates");
  await page
    .getByRole("button", { name: /Create your first template|New template/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill(`Welcome ${RUN}`);
  await dialog.getByRole("button", { name: "Create and edit", exact: true }).click();
  await expect(page).toHaveURL(/\/templates\/[0-9a-f-]+$/);

  const preview = page.frameLocator('iframe[title="Rendered email preview"]');
  await expect(preview.getByText("Write your message here.")).toBeVisible();

  await page.getByRole("tab", { name: "Subject", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Subject", exact: true })
    .fill("Welcome to {{workspace.name}}");
  await expect(page.getByText("Draft saved")).toBeVisible();
  await expect(page.getByText("Welcome to Acme")).toBeVisible();

  // Rendering is strict: the preview data must define every variable the template uses.
  await typeInCodeEditor(page, "Preview data JSON", '{"orderId": "A-17"}');
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "HTML", exact: true }).click();
  await typeInCodeEditor(page, "HTML body", `Order {{data.orderId}} {{> footer-${RUN}`);
  await expect(page.getByText("Draft saved")).toBeVisible();
  await expect(preview.getByText("Unsubscribe")).toBeVisible();
  await expect(preview.getByText("Order A-17")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("textbox", { name: "Preview data JSON" })).toContainText("A-17");
  await expect(preview.getByText("Order A-17")).toBeVisible();

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published v1")).toBeVisible();
});

test("a template error is shown inline and blocks saving", async () => {
  await page.getByRole("tab", { name: "Subject", exact: true }).click();
  await page.getByRole("textbox", { name: "Subject", exact: true }).fill("Broken {{#if}}");
  await expect(page.getByText(/Not saved: \d+ problem/)).toBeVisible();
  await expect(
    page.getByRole("list", { name: "The draft has problems and was not saved", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Subject", exact: true })
    .fill("Welcome to {{workspace.name}}");
  await expect(page.getByText("Draft saved")).toBeVisible();
});

test("send a test email of the template to Mailpit", async ({ request }) => {
  await page.getByRole("button", { name: "Send test", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Send to", { exact: true }).fill("tester@example.com");
  await dialog.getByRole("button", { name: "Send test", exact: true }).click();
  await expect(page.getByText("Test email sent to tester@example.com")).toBeVisible();

  await expect
    .poll(async () =>
      (await mailpitMessages(request, "tester@example.com")).map((message) => message.Subject),
    )
    .toContain("[Test] Welcome to Acme");
});

test("JSON editor keeps the cursor while typing quickly", async () => {
  await page.goto("/events");
  await page
    .getByRole("button", { name: /Track event/ })
    .first()
    .click();
  const json = '{"orderId": "A-17", "items": [1, 2, 3], "note": "typed fast"}';
  await typeInCodeEditor(page, "Event data JSON", json);
  await expect(page.getByRole("textbox", { name: "Event data JSON", exact: true })).toHaveText(
    json,
  );
  await page.keyboard.press("Escape");
});

test("create a contact (recovering from a rejected CSRF token) and an audience", async () => {
  await page.goto("/contacts");
  const responses: number[] = [];
  page.on("response", (response) => {
    if (response.url().endsWith("/api/v1/contacts") && response.request().method() === "POST") {
      responses.push(response.status());
    }
  });
  // The token is stable for the session; simulate a stale one (another tab signed in again) by
  // sending a header that does not match the cookie on the first attempt only.
  let tampered = false;
  await page.route("**/api/v1/contacts", async (route) => {
    if (tampered || route.request().method() !== "POST") {
      await route.fallback();

      return;
    }

    tampered = true;
    await route.continue({
      headers: { ...route.request().headers(), "x-xsrf-token": "stale-token" },
    });
  });

  await page
    .getByRole("button", { name: /New contact|Add your first contact/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Email", { exact: true }).fill(`grace-${RUN}@example.com`);
  await dialog.getByRole("button", { name: "Create contact", exact: true }).click();
  await expect(page).toHaveURL(/\/contacts\/[0-9a-f-]+$/);
  expect(responses).toEqual([403, 201]);
  await page.unroute("**/api/v1/contacts");

  await page.goto("/audiences/new");
  await page.getByLabel("Name", { exact: true }).fill(`Everyone ${RUN}`);
  await page.getByLabel("Key", { exact: true }).fill(`everyone-${RUN}`);
  await expect(page.getByText("Estimated recipients")).toBeVisible();
  await page.getByRole("button", { name: "Create audience", exact: true }).click();
  await expect(page).toHaveURL(/\/audiences\/[0-9a-f-]+$/);
});

test("build, save and publish a sequence", async () => {
  await page.goto("/sequences");
  await page
    .getByRole("button", { name: /New sequence|Create your first sequence/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill(`Onboarding ${RUN}`);
  await dialog.getByLabel("Key", { exact: true }).fill(`onboarding-${RUN}`);
  await dialog.getByLabel("Event name", { exact: true }).fill("user.signed_up");
  await dialog.getByRole("button", { name: "Create and open builder", exact: true }).click();
  await expect(page).toHaveURL(/\/sequences\/[0-9a-f-]+$/);

  // A new sequence is already saved: Save draft stays disabled until something changes.
  await expect(page.getByRole("button", { name: "Save draft", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Publish", exact: true }).click();

  await expect(page.getByText(/live v1/)).toBeVisible();
});

test("campaign test send of a marketing template", async ({ request }) => {
  await page.goto("/templates");
  await page.getByRole("button", { name: "New template", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill(`Newsletter ${RUN}`);
  await dialog.getByLabel("Category", { exact: true }).selectOption("MARKETING");
  await dialog.getByRole("button", { name: "Create and edit", exact: true }).click();
  await expect(page.getByText("Draft saved")).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published v1")).toBeVisible();

  await page.goto("/campaigns/new");
  await page.getByLabel("Campaign name", { exact: true }).fill("November");
  await page.getByLabel("Template", { exact: true }).selectOption({ label: `Newsletter ${RUN}` });
  await page.getByLabel("Audience", { exact: true }).selectOption({ label: `Everyone ${RUN}` });
  await page.getByRole("button", { name: "Create draft", exact: true }).click();
  await expect(page).toHaveURL(/\/campaigns\/[0-9a-f-]+$/);

  await page.getByRole("button", { name: /Send test/ }).click();
  const testDialog = page.getByRole("dialog");
  await testDialog.getByLabel("Recipients", { exact: true }).fill("campaign-test@example.com");
  await testDialog.getByRole("button", { name: /Send test/ }).click();
  await expect
    .poll(async () => (await mailpitMessages(request, "campaign-test@example.com")).length)
    .toBeGreaterThan(0);
});

function pkce() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  return { verifier, challenge };
}

/**
 * MCP clients identify themselves with a client ID metadata document (CIMD): an HTTPS URL the
 * server fetches from a public address. The Docker stack cannot serve one, so this scenario runs
 * only when such a document is provided:
 *   E2E_MCP_CLIENT_ID     HTTPS URL of the metadata document (the client id)
 *   E2E_MCP_REDIRECT_URI  a redirect URI the document lists (intercepted by the browser; a
 *                         loopback address such as http://127.0.0.1:9999/callback works best)
 *   E2E_MCP_CLIENT_NAME   the document's client_name
 */
const MCP_CLIENT_ID = process.env.E2E_MCP_CLIENT_ID ?? "";
const MCP_REDIRECT_URI = process.env.E2E_MCP_REDIRECT_URI ?? "http://127.0.0.1:9999/callback";
const MCP_CLIENT_NAME = process.env.E2E_MCP_CLIENT_NAME ?? "";

test("MCP OAuth consent: approve a client and see it under MCP connections", async ({
  request,
}) => {
  test.skip(!MCP_CLIENT_ID || !MCP_CLIENT_NAME, "Needs E2E_MCP_CLIENT_ID and E2E_MCP_CLIENT_NAME");
  const redirectUri = MCP_REDIRECT_URI;
  const clientId = MCP_CLIENT_ID;
  const { verifier, challenge } = pkce();
  const authorize = new URL(`${API}/api/oauth/authorize`);
  authorize.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "contacts:read messages:send",
    state: "e2e-state",
    code_challenge: challenge,
    code_challenge_method: "S256",
    resource: `${API}/mcp`,
  }).toString();

  let callback: URL | null = null;
  await page.route(`${new URL(redirectUri).origin}/**`, async (route) => {
    callback = new URL(route.request().url());
    await route.fulfill({ status: 200, body: "callback received" });
  });

  await page.goto(authorize.toString());
  await expect(page).toHaveURL(/\/oauth\/consent\?request=/);
  await expect(
    page.getByText(`${MCP_CLIENT_NAME} wants to access your LibreOutbox.`),
  ).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /^Acme/ })).toBeChecked();
  await page.getByRole("checkbox", { name: /^Send / }).uncheck();
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText("callback received")).toBeVisible();

  const received = callback as URL | null;
  expect(received?.searchParams.get("state")).toBe("e2e-state");
  const code = received?.searchParams.get("code") ?? "";
  const token = await request.post(`${API}/api/oauth/token`, {
    form: {
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      code_verifier: verifier,
    },
  });
  expect(token.status()).toBe(200);
  expect(((await token.json()) as { scope: string }).scope).toBe("contacts:read");

  await page.goto("/settings/mcp");
  await expect(page.getByText("Your connections")).toBeVisible();
  await expect(page.getByText(MCP_CLIENT_NAME).first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: `Workspaces of ${MCP_CLIENT_NAME}` }),
  ).toBeVisible();
});
