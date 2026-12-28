/** Name of the `<meta>` tag carrying the dashboard's version (absent when versions are turned off). */
export const VERSION_META_NAME = "libreoutbox-version";

/**
 * The running dashboard version, or null when the operator turned versions off with
 * `LIBREOUTBOX_VERSIONS_ENABLED=false`; every version feature is hidden then.
 */
export function getDashboardVersion(): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const meta = document.querySelector<HTMLMetaElement>(`meta[name="${VERSION_META_NAME}"]`);

  return meta?.content ? meta.content : null;
}
