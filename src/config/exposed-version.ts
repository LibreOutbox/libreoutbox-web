import packageJson from "@/../package.json";

type EnvSource = Record<string, string | undefined>;

/**
 * The version the root layout sends to the browser, or null when `LIBREOUTBOX_VERSIONS_ENABLED` is
 * `false`. Import this only from server components: `package.json` must never reach a client bundle,
 * where the version would be readable whatever the setting says.
 */
export function readExposedVersion(source: EnvSource = process.env): string | null {
  const value = source.LIBREOUTBOX_VERSIONS_ENABLED?.trim().toLowerCase();

  if (value === undefined || value === "" || value === "true") {
    return packageJson.version;
  }

  if (value === "false") {
    return null;
  }

  throw new Error("Invalid configuration: LIBREOUTBOX_VERSIONS_ENABLED must be true or false.");
}
