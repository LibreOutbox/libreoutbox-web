# syntax=docker/dockerfile:1.7
# LibreOutbox Web: production image (Next.js standalone output).
# The API URL is runtime configuration (LIBREOUTBOX_API_URL), so one image works for every deployment.
#
# Runtime base: Google distroless Node.js 26 (Debian 13), nonroot variant. It contains Node.js, glibc,
# CA certificates and tzdata, but no shell, package manager or coreutils. The build stage uses Debian 13
# as well, so native modules in the standalone output (sharp) are built for the same C library.

ARG BUILD_IMAGE=node:26.15.1-trixie-slim@sha256:4c639e467eb49f2898bf18c790355d70dbc50d4b179af2370e202e30e57d96bf
ARG RUNTIME_IMAGE=gcr.io/distroless/nodejs26-debian13:nonroot@sha256:1999add58ac3e8267655ac284abb7a518edd4bc39c2d41fa77beb50844421661

FROM ${BUILD_IMAGE} AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# Install exactly what package-lock.json pins; dependency lifecycle scripts never run.
FROM base AS deps
COPY package.json package-lock.json .npmrc ./
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts --no-audit --no-fund

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Minimal runtime: only the standalone server, static assets and public files; no dev dependencies.
FROM ${RUNTIME_IMAGE}
# Set by the release workflow.
ARG VERSION=0.0.0-dev
ARG REVISION=unknown
LABEL org.opencontainers.image.title="LibreOutbox Web" \
      org.opencontainers.image.description="Open-source dashboard for the LibreOutbox email automation platform" \
      org.opencontainers.image.source="https://github.com/libreoutbox/libreoutbox-web" \
      org.opencontainers.image.url="https://libreoutbox.com" \
      org.opencontainers.image.licenses="AGPL-3.0-only" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${REVISION}"

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

WORKDIR /app
# Root-owned and read-only for the runtime user (65532): nothing in the image is writable by the
# service, so it also runs with a read-only root file system.
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

USER 65532:65532
EXPOSE 3000

# Exec form needs no shell.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health',{signal:AbortSignal.timeout(2000)}).then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]

ENTRYPOINT ["/nodejs/bin/node"]
CMD ["server.js"]
