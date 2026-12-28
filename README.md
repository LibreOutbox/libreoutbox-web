# LibreOutbox Web

[![CI](https://github.com/libreoutbox/libreoutbox-web/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/libreoutbox/libreoutbox-web/actions/workflows/ci.yml)
[![CodeQL](https://github.com/libreoutbox/libreoutbox-web/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/libreoutbox/libreoutbox-web/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/LibreOutbox/libreoutbox-web/badge)](https://scorecard.dev/viewer/?uri=github.com/LibreOutbox/libreoutbox-web)
[![Release](https://img.shields.io/github/v/release/libreoutbox/libreoutbox-web?sort=semver)](https://github.com/libreoutbox/libreoutbox-web/releases)
[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)
[![Node.js 26](https://img.shields.io/badge/node-26-339933?logo=nodedotjs&logoColor=white)](.nvmrc)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-fe5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org)
[![Discord](https://img.shields.io/badge/chat-Discord-5865F2?logo=discord&logoColor=white)](https://discord.gg/GAKrpYvFgD)

LibreOutbox Web is the open-source dashboard for [LibreOutbox](https://github.com/libreoutbox/libreoutbox):
transactional email, automation sequences and campaigns you can self-host. It is a Next.js
application that talks to the LibreOutbox server only through its HTTP API, so the server works
without it.

The product documentation (installation, configuration, operations) lives in the separate
`libreoutbox-docs` repository.

## Prerequisites

- Node.js 26 (the exact version is in [`.nvmrc`](.nvmrc)) with npm 11.10 or later.
- A running LibreOutbox server, by default on <http://localhost:8080> (see the server's README).

## Run locally

```sh
npm ci
LIBREOUTBOX_API_URL=http://localhost:8080 npm run dev
```

Open <http://localhost:3000>. On a fresh server you are taken to the first-run setup. You can also copy
`.env.example` to `.env.local` instead of setting the variable on the command line.

## Container image

Releases are published to the GitHub Container Registry for `linux/amd64` and `linux/arm64`:

```sh
docker pull ghcr.io/libreoutbox/libreoutbox-web:1
docker run -d -p 3000:3000 --read-only --cap-drop ALL \
  -e LIBREOUTBOX_API_URL=https://api.example.com ghcr.io/libreoutbox/libreoutbox-web:1
```

`LIBREOUTBOX_API_URL` is read at runtime, so one image works for every deployment; it is the URL the
browser uses to reach the API. `LIBREOUTBOX_DOCS_URL` (optional) adds links to the documentation.
`LIBREOUTBOX_MCP_URL` (optional) is the MCP server URL shown for connecting AI assistants, when the
server serves MCP from its own host; it defaults to the API URL followed by `/mcp`.
`LIBREOUTBOX_VERSIONS_ENABLED=false` (optional) hides the About page and the update notice and keeps the
dashboard's version out of its pages; the server and the renderer have their own switches.
Images are signed and carry build provenance and an SBOM; [SECURITY.md](SECURITY.md) shows how to
verify them.

## Test

```sh
npm test          # unit and component tests
npm run check     # formatting, lint, type check, API types and tests with coverage
npm run e2e       # Playwright against the released server and renderer, all in Docker
```

## Contributing and community

- [Contributing guide](CONTRIBUTING.md) and the development rules in [AGENTS.md](AGENTS.md)
- [Code of Conduct](CODE_OF_CONDUCT.md), [Governance](GOVERNANCE.md), [Support](SUPPORT.md)
- [Security policy](SECURITY.md): report vulnerabilities privately
- [Trademark policy](TRADEMARKS.md) and the [Contributor License Agreement](legal/CLA.md)

## License

LibreOutbox Web is licensed under the [GNU Affero General Public License v3.0](LICENSE).

The Manrope font in `src/fonts/manrope/` (used for the LibreOutbox wordmark) is licensed under the
[SIL Open Font License 1.1](public/licenses/manrope-OFL.txt). The LibreOutbox logo and icons come
from the `libreoutbox-docs` repository, which is their source of truth.
