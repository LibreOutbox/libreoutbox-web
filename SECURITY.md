# Security policy

LibreOutbox handles email addresses, message content and provider credentials, so we treat security
reports as our highest priority.

## Reporting a vulnerability

**Please do not open public issues for security problems.**

- Preferred: use GitHub's private vulnerability reporting ("Report a vulnerability" on the
  [Security tab](https://github.com/libreoutbox/libreoutbox-web/security/advisories/new)).
- Alternatively email **security@libreoutbox.com**.

Please include the affected version or commit, a description of the issue and its impact, and steps to
reproduce. We will:

1. acknowledge your report within **3 business days**,
2. confirm the issue and agree on a fix timeline within **10 business days**,
3. release a fix and publish a GitHub Security Advisory (with a CVE when appropriate), crediting you
   unless you prefer to stay anonymous.

We ask you to give us up to **90 days** to release a fix before disclosing publicly, and to avoid
accessing data that is not yours, degrading service for others or social engineering.

## Supported versions

| Version              | Supported |
| -------------------- | --------- |
| latest `1.x` release | ✅        |
| older releases       | ❌        |

## Hardening guidance for operators

- Serve the dashboard over HTTPS on the same site as the API, and set `LIBREOUTBOX_API_URL` to the
  API's public HTTPS URL; the dashboard's Content Security Policy only allows that origin.
- Run the container with a read-only file system, without capabilities and with `no-new-privileges`;
  the image needs no writable path.
- Images are signed with Sigstore cosign and ship SLSA build provenance and an SBOM; verify them
  before deploying (the certificate identity is case-sensitive):

  ```sh
  cosign verify ghcr.io/libreoutbox/libreoutbox-web:x.x.x \
    --certificate-identity https://github.com/LibreOutbox/libreoutbox-web/.github/workflows/release.yml@refs/heads/main \
    --certificate-oidc-issuer https://token.actions.githubusercontent.com
  gh attestation verify oci://ghcr.io/libreoutbox/libreoutbox-web:x.x.x --owner LibreOutbox
  ```

  Each GitHub release also has the SBOM attached as a CycloneDX file.
