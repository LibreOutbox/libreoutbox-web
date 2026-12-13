#!/bin/sh
# Runs the Playwright end-to-end suite against the released server and renderer in Docker (nothing
# on the host):
#
#   npm run e2e
#
# Builds the dashboard image, starts PostgreSQL, the renderer, Mailpit, the server and the
# dashboard, reads the one-time setup code from the server log (like a self-hoster would), runs the
# suite and stops everything again. Set E2E_KEEP=1 to leave the stack running, LIBREOUTBOX_WEB_IMAGE
# to test an existing dashboard image instead of building one.
set -eu

cd "$(dirname "$0")/.."
COMPOSE="docker compose -f e2e/compose.yaml"

# The Playwright image ships the browsers for exactly one @playwright/test version.
PLAYWRIGHT_PACKAGE=$(sed -n 's/.*"@playwright\/test": "\([^"]*\)".*/\1/p' package.json)
PLAYWRIGHT_IMAGE=$(sed -n 's/.*mcr.microsoft.com\/playwright:v\([^-@]*\)-.*/\1/p' e2e/compose.yaml)

if [ "$PLAYWRIGHT_PACKAGE" != "$PLAYWRIGHT_IMAGE" ]; then
  echo "@playwright/test is $PLAYWRIGHT_PACKAGE but e2e/compose.yaml uses the Playwright image for $PLAYWRIGHT_IMAGE; update both together." >&2
  exit 1
fi

if [ -z "${LIBREOUTBOX_WEB_IMAGE:-}" ]; then
  docker build -t libreoutbox-web:e2e .
fi

cleanup() {
  $COMPOSE --profile test ps -a

  if [ "${E2E_KEEP:-0}" != "1" ]; then
    $COMPOSE --profile test down -v --remove-orphans
  fi
}
trap cleanup EXIT

$COMPOSE up -d --build --wait postgres renderer mailpit server dashboard
$COMPOSE --profile test run --rm --no-deps server-ready

E2E_SETUP_CODE=$($COMPOSE logs server | grep -Eo '[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}' | tail -1 || true)
export E2E_SETUP_CODE

if [ -z "$E2E_SETUP_CODE" ]; then
  echo "No setup code found in the server log." >&2
  exit 1
fi

$COMPOSE --profile test run --rm --no-deps playwright
