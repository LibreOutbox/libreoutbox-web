<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# LibreOutbox Web: agent and contributor rules

`libreoutbox-web` is the open-source dashboard for the LibreOutbox email automation server. It is a
standalone project: keep code, examples, dependencies and documentation independent of any other
application. The backend lives in a separate repository and is consumed only through its HTTP API.

## Local development commands

Nothing is installed on the host. Every Node, npm, Next.js, Vitest, ESLint and Prettier command runs
inside the pinned Node image (see `Dockerfile` for the exact tag). The `npm` cache lives in a named
volume so repeated runs stay fast. Give containers a memory limit; the build machine is shared.

```sh
# Shorthand used below
alias lo-node='docker run --rm -it --memory=2g -v "$PWD":/app -w /app -v libreoutbox-npm-cache:/root/.npm node:26.15.1-trixie-slim'

lo-node npm ci                 # install exactly what package-lock.json pins
lo-node npm run check          # format:check + lint + typecheck + generate:api:check + test:coverage
lo-node npm run generate:api   # regenerate API types from openapi/libreoutbox-api.json
lo-node npm run lint:fix       # ESLint autofix
lo-node npm run format         # Prettier write
lo-node npm test               # Vitest once
lo-node npm run test -- --watch src/features/contacts   # focused watch run
docker build -t libreoutbox-web .                         # production image
npm run e2e                                               # Playwright suite in Docker (scripts/e2e.sh)
```

- Run one heavy command (install, build, coverage) at a time.
- Do not start long-running dev servers unless you were asked to; if you need one, run
  `lo-node npm run dev -- --hostname 0.0.0.0` with `-p 3000:3000` and stop it afterwards.
- `.npmrc` enforces `ignore-scripts`, `engine-strict`, `save-exact` and a 7-day `min-release-age`. Do not
  weaken these. When adding a dependency, check its maintenance, licence and weekly downloads first and
  explain the reason in the pull request.
- `node_modules` holds native binaries for the platform that installed it: an install made by
  `lo-node npm ci` (Linux) does not run on a macOS host and vice versa. Do not mix the two in one
  checkout; reinstall when switching.

## Implementation rules

- Follow Next.js and React best practices and the practices already established in this project.
- Always use react-hook-form with Zod schemas and validation for forms, following existing form
  implementations (`zodResolver`, shared field components, server field errors mapped with
  `applyServerFieldErrors`).
- Keep each component in its own file; do not define multiple components in one file. Small private
  helpers (pure functions, constants) may live next to the component that uses them.
- Design reusable, composable components where it makes sense. Prefer composition (children, slots)
  over boolean prop explosions.
- Read the OpenAPI document (`openapi/libreoutbox-api.json`, or the running server's
  `/internal/openapi`), including operation descriptions, before implementing or changing an API
  integration. Use the generated types (`Schema<"...">`, `api.*`, `useApi`); never hand-write API
  types or guess a field name. Record what the document does not express in "API facts the OpenAPI
  document does not state" below, or in a comment next to the hook that relies on it.
- Keep files small and single-purpose. Pure logic (conversion, validation, formatting) goes into plain
  TypeScript modules that do not import React, so it can be unit tested in isolation.
- TypeScript is strict with `noUncheckedIndexedAccess`. Do not use `any`, non-null assertions or
  `@ts-ignore`; narrow with Zod or type guards instead.

## Folder structure and feature boundaries

```
src/
  app/          Next.js routes only. Thin files that compose feature components; no business logic.
  components/   Shared, feature-agnostic UI. `components/ui` holds the shadcn/ui primitives.
  config/       Runtime and build configuration (validated env, navigation).
  features/     One folder per product area (contacts, templates, sequences, ...).
  hooks/        Shared React hooks.
  lib/          Shared infrastructure: API client, auth session, permissions, formatting, utils.
  testing/      Test utilities, MSW server and handlers, fixtures.
```

Each feature contains only the subfolders it needs:

```
src/features/<feature>/
  api/          SWR hooks (`use-<thing>.ts`), mutation functions and the feature's API types/schemas.
  components/   Feature components (one per file).
  hooks/        Feature-specific hooks that are not data fetching.
  lib/          Pure logic for the feature (conversion, validation), with tests next to it.
  schemas/      Zod form schemas.
```

Dependency direction is one way: `lib`/`components`/`hooks`/`config` → `features` → `app`. ESLint
(`import/no-restricted-paths`) enforces it:

- Shared code (`components`, `hooks`, `lib`, `config`) must not import from `features` or `app`.
- `features` must not import from `app`.
- A feature may import from another feature's `api` folder only (its data hooks and types). Components,
  forms and internal logic stay private. If two features need the same UI or logic, move it to shared
  code (for example the predicate builder lives in `src/components/predicate-builder` and
  `src/lib/predicates`).
- Use the `@/` alias for imports outside the current folder; avoid `../../` chains.
- Do not add barrel `index.ts` files; import modules directly.

## Data fetching and the API client

- Types come from the server's OpenAPI document: `openapi/libreoutbox-api.json` →
  `npm run generate:api` → `src/lib/api/generated/schema.ts` (never edit it; `npm run check` fails when
  it is stale). The server documents required and nullable response properties. A nullable field
  (`T | null`) may be `null` or missing: handle both with `??`, optional chaining or `isNullish`
  (`src/lib/nullish.ts`), never with only `=== undefined` or only `=== null`. Map to `undefined` with
  `value ?? undefined` where a form or request expects it, and add no fallbacks for required fields
  (`no-unnecessary-condition` reports them). Commit the snapshot and the generated file together.
- To update the snapshot, run the backend (its `local` profile uses embedded H2; with Docker:
  `./gradlew :libreoutbox-server:bootRun --args='--spring.profiles.active=local'` in
  `eclipse-temurin:25-jdk`, see the backend's AGENTS.md), then
  `lo-node sh -c 'npm run generate:api -- --fetch http://host.docker.internal:8080/internal/openapi'`
  (the script drops `servers` and regenerates the types). Fix the type errors it causes.
- `LIBREOUTBOX_API_URL` is the server's public base URL. API paths already start with `/api`, so a
  trailing `/api` in the variable is accepted and removed; a reverse-proxy prefix is kept.
- `LIBREOUTBOX_DOCS_URL` (optional) is the documentation site's base URL. Build documentation links
  with `docsUrl(DOCS_PAGES.…)` or `DocsLink` (`src/lib/docs.ts`, `src/components/docs-link.tsx`) and
  hide them when it returns null; never hard-code a documentation host.
- `LIBREOUTBOX_MCP_URL` (optional) is the MCP server URL (the server's `LIBREOUTBOX_MCP_URL`); build it
  with `mcpUrl(apiUrl, mcpUrl)` (`src/features/mcp/lib/redirect.ts`), which falls back to `<API URL>/mcp`.
- `LIBREOUTBOX_VERSIONS_ENABLED` (optional, default `true`): when `false`, the root layout leaves out the
  version `<meta>` tag and every version feature disappears. Read the version with `getDashboardVersion()`
  (`src/lib/dashboard-version.ts`); import `src/config/exposed-version.ts` (and so `package.json`) only
  from server components, so the version never reaches a client bundle.
- Call the API with the typed helpers in `src/lib/api/openapi.ts` (`api.get("/api/v1/templates/{id}",
{ params: { id } })`); all HTTP goes through `src/lib/api/client.ts`. Never call `fetch` for the
  LibreOutbox API anywhere else.
- The client sends `credentials: "include"`, the `X-Workspace-Id` header for workspace-scoped calls, and
  the CSRF double-submit header (`X-XSRF-TOKEN` from the `XSRF-TOKEN` cookie, fetched from
  `GET /api/v1/auth/csrf` when missing) on unsafe methods. The token is stable per session and
  replaced by setup, login, sign-up, invitation registration and logout, so the cookie is read before
  every request, never cached. A `403 CSRF_TOKEN_INVALID` is retried once after a token refresh
  (concurrent requests share one refresh) as a safety net; this is safe for every method because the
  server rejects the request before any controller runs. Other `403`s are never retried. It throws a typed `ApiError` parsed
  from the contract's envelope (`error.code`, `error.fields` with `line`/`column`/`partial`, `traceId`)
  and redirects to `/login?returnTo=...` on `401`.
- Reads use the typed SWR hooks `useApi`/`useApiList`/`useApiInfiniteList` from `src/lib/api/swr.ts`
  inside each feature's `api` folder. Keys are `[resolved path, workspace id, query]`, so switching
  workspace never shows another tenant's cached data. Identity and OAuth consent endpoints are not
  workspace-scoped (`workspaceScoped: false`). Feature `api` folders re-export schema types under
  domain names (`export type Template = Schema<"TemplateResponse">`) and keep path constants
  (`TEMPLATES_PATH`) for `useRevalidate`.
- Every list returns `{items, page: {number, size, totalElements, hasNext, nextCursor}}`
  (`src/lib/api/pagination.ts`). Offset lists take `page`, `size` (at most 100) and `sort`
  (`["field,direction"]`, only the fields the operation description lists; export them as
  `<THING>_SORT_FIELDS`); `totalElements` is null where the server does not count. Cursor lists
  (messages, events, activity, runs, recipients, audience members, audit log) take `cursor` and `size`
  and are never counted. Pages keep `page`/`cursor`/`q`/`sort`/filters in the URL with
  `useListParams` and render `ListPagination` through `DataTable`'s `pagination` slot (columns opt in
  to sorting with `sortField`); lists inside cards use `useCursorPager`; timelines use
  `useApiInfiniteList` with `LoadMoreButton`. `q` is a prefix or exact match on the server: debounce
  it (`SearchInput`) and never filter or sort server lists in the browser.
- Mutations are plain async functions in the same `api` folder. After success, revalidate affected lists
  with `useRevalidate()` from `src/lib/api/swr.ts` (it uses the scoped SWR cache, so tests stay
  isolated). Show results with `sonner` toasts.
- Branch on `ApiError.code`, never on `message`. Map `fieldErrors` onto form fields with
  `applyServerFieldErrors`. Handle `503 SERVICE_UNAVAILABLE` (renderer down) and `409 CONFLICT`
  (concurrent edit) where they can happen.
- Validate responses with Zod where a malformed response would be unsafe or confusing (auth, session,
  setup status, runtime config). Keep schemas next to the hook that uses them.

## API facts the OpenAPI document does not state

- **Same-site deployment.** The session cookie is `SameSite=Lax` (path `/api`) and the CSRF token is
  read from the `XSRF-TOKEN` cookie, so the dashboard and API must be same-site (for example
  `app.example.com` and `api.example.com` with the cookie domain `example.com`) or served from one
  origin behind a reverse proxy, with CORS allowing the dashboard origin with credentials. The
  server's OAuth consent URL must point to `<dashboard>/oauth/consent` for MCP clients.
- Nullable response fields are usually left out of the JSON rather than sent as `null`; handle both.
- Create and update responses carry the stored `createdAt`/`updatedAt`; the template live preview
  re-renders when the saved draft's `updatedAt` changes.
- Template drafts are validated on every save; field errors carry `line`, `column` and `partial`.
  Render errors of previews and test sends use `field: "template"`.
- Client-side validation mirrors the server where it is explicit (the server stays the authority):
  key formats live in `src/lib/key-format.ts`; sequence rules (step keys, reachability, loops need a
  `DELAY` or `WAIT_FOR_EVENT` step) in `src/features/sequences/lib/validation.ts`; numeric limits in
  the Zod form schemas; provider settings are validated from `GET /api/v1/providers/types`.
- Template drafts autosave 300 ms after the last change and the live preview renders the saved draft
  through `POST /api/v1/templates/{id}/preview`. Partials are saved explicitly because every save is a
  revision; publishing a template pins the partial revisions.
- `GET /api/v1/messages/{id}/preview` answers `410 MESSAGE_CONTENT_EXPIRED` once the render data was
  purged (retention, erasure, deleted template). Message links flagged `possiblyOneTime` may be
  consumed by opening them, so they are only opened after a warning.
- Workspace email link templates (`links` on `PATCH /api/v1/workspaces/{id}`): an omitted field is
  unchanged and `null` or `""` resets it, but `UpdateEmailLinksRequest` does not mark the fields
  nullable, so the dashboard resets with `""`. The server trims templates; the body unsubscribe link
  falls back to the one-click link, then to `linkDefaults`. Provider feedback URLs are built by the
  server from the workspace's template: show them as returned, never build them in the browser.
- `GET /api/v1/system/versions` (`system:read`, owners and admins) answers `enabled: false` without
  components when the server's versions are turned off. It never knows the dashboard's version, so the
  dashboard adds its own. Update notices cover minor, major and security updates (`minimumSecure`);
  plain patches show only on the About page.
- The OAuth consent page navigates only to a `redirectUri` with the same scheme, host, port and path as
  the authorization request's `redirectUri`. MCP clients identify themselves with client ID metadata
  documents only (no dynamic registration).

## Performance

LibreOutbox serves many tenants sending thousands of emails per second, so the dashboard must stay fast
with large workspaces. Consider performance in every design.

- Never load unbounded data: lists use server-side pagination, filtering and search; large tables use
  virtualization. Do not fetch whole collections to count, filter or sort them in the browser.
- Keep client bundles small (lazy-load heavy editors such as the sequence builder and code editors;
  `CodeEditor` loads CodeMirror lazily) and avoid request waterfalls.
- Code editors own their document (`src/components/codemirror`): never write a `value` prop back
  into CodeMirror on every change; pass stable `extensions` (create them once with `useState`).
- Debounce expensive live requests (search, previews, estimates) and cancel stale ones.

## Security

- Never use `dangerouslySetInnerHTML` in project code (the generated shadcn `ui/chart.tsx` uses it for
  CSS variables only; `react/no-danger` is enforced everywhere else). The only place that renders untrusted HTML is the email preview,
  which uses `<iframe sandbox="" srcDoc>` (no scripts, no same-origin, no forms) via
  `src/components/email-preview-frame.tsx`. Scripts run only with the per-request CSP nonce (Next.js
  and the theme provider apply it); the root layout passes the runtime configuration to the browser
  in `<meta>` tags, not in an inline script.
- Validate environment variables with Zod (`src/config/runtime-env.ts`). Never put secrets in
  `NEXT_PUBLIC_*` variables or in the runtime configuration `<meta>` tags: everything there is public.
- Redirect targets taken from the URL (`returnTo`) must go through `sanitizeReturnTo`, which accepts
  same-origin relative paths only.
- Secrets returned once by the API (API key secrets, invitation links) are shown once, never stored in
  SWR caches, local storage or logs, and are cleared when the dialog closes.
- Do not log request bodies, email content or tokens to the console.
- The CSP is set per request in `src/proxy.ts`; static security headers come from `next.config.ts`. Any new external origin must be
  justified in the pull request.

## UI, design and accessibility

- Add primitives with `npx shadcn add <name>` inside Docker. The CLI rewrites imports to a `cn` package
  and adds it to `package.json`: point imports back to `@/lib/utils` and `npm uninstall cn`.
- Use shadcn/ui primitives from `src/components/ui` and the shared building blocks in
  `src/components` (page header, data table, empty state, confirm dialog, form fields).
- Every list has a loading skeleton, an empty state with a call to action, and an error state with retry.
- Destructive actions use the confirm dialog; results are reported with toasts.
- Hide or disable actions the current role lacks (`usePermissions().can("contacts:write")`), but never
  rely on that for security: the backend enforces every permission.
- Accessibility: every input has a visible `<Label>`; errors are linked with `aria-invalid` and
  `aria-describedby`; icon-only buttons have an `aria-label` or `sr-only` text; dialogs have a title;
  colour is never the only signal (status badges include text); keyboard navigation must work.
- Support light and dark themes through CSS variables; do not hard-code colours.

## Testing

- Vitest + Testing Library + `user-event`, with MSW (`src/testing/msw`) for HTTP. Do not mock `fetch`
  directly and do not mock the module under test.
- Name test files `<module>.test.ts(x)` next to the code. Describe behaviour, not implementation.
- Structure each test with exact `// GIVEN`, `// WHEN`, `// THEN` comments (no trailing prose) and a blank
  line before each stage that follows code. Use `// WHEN` + `// THEN` alone when there is no setup.
- Test validation and edge cases, not only the happy path: boundary values, invalid input, server
  field errors, empty and error states, permission-dependent UI. Use `it.each` for tables of cases.
- Avoid tests that mirror boilerplate (rendering a static label, re-testing shadcn primitives).
- Coverage is enforced at 80% for lines, functions, branches and statements (`npm run test:coverage`).
  shadcn primitives, type-only files, config files and route files that only compose components are
  excluded.

## Formatting and linting

- Prettier (with `prettier-plugin-tailwindcss`) formats everything; ESLint (flat config, Next.js
  core-web-vitals + TypeScript + typescript-eslint strict rules + import boundaries) lints it.
- Run `npm run format` and `npm run lint:fix` before `npm run check`. `npm run check` must pass before
  every commit.
- Use explicit braces with bodies on separate lines and blank lines between logical steps.

## Git commits

- Use Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `build:`, `ci:`, `chore:`).
  Commit meaningful, working increments only.
- Do not add `Co-Authored-By` trailers or other AI attribution lines to commit messages.
- Commit messages, pull request descriptions and code comments are public. Describe what a change
  does and the rule it follows, not how the code could be attacked: do not explain potential attack
  vectors, exploit paths or weaknesses unless a maintainer explicitly asks for it. Naming a published
  advisory (a CVE or GHSA ID) is fine. Report suspected vulnerabilities privately, as the security
  policy describes.
- The project follows SemVer from `1.0.0`; release-please derives versions from the commits.
  `feat`, `fix` and `build` commits open a release pull request, so use `build` only for changes to
  what ships (runtime dependencies, the Docker image, the production build) and `chore` for tooling.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
