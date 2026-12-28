import type { SystemComponent, SystemVersions } from "../api/versions";

export type UpdateState = "UNKNOWN" | "UP_TO_DATE" | "PATCH" | "UPDATE" | "SECURITY";

export type ComponentStatus = {
  component: SystemComponent;
  /** Running versions: several while renderer replicas differ, none when unknown. */
  running: string[];
  latest: string | null;
  releaseUrl: string | null;
  state: UpdateState;
};

export const COMPONENT_LABELS: Record<SystemComponent, string> = {
  SERVER: "Server",
  DASHBOARD: "Dashboard",
  RENDERER: "Renderer",
};

type Version = readonly [major: number, minor: number, patch: number];

/** Parses a release version; null for anything else, such as a development build. */
function parseVersion(value: string): Version | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value);

  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

function compareVersions(left: Version, right: Version): number {
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

/** How far the oldest running version is behind. A version newer than the latest is up to date. */
export function updateState(
  running: readonly string[],
  latest: string | null | undefined,
  minimumSecure: string | null | undefined,
): UpdateState {
  const versions = running.map(parseVersion).filter((version) => version !== null);
  const oldest = versions.toSorted(compareVersions)[0];
  const newest = latest ? parseVersion(latest) : null;

  if (!oldest || !newest) {
    return "UNKNOWN";
  }

  if (compareVersions(oldest, newest) >= 0) {
    return "UP_TO_DATE";
  }

  const secure = minimumSecure ? parseVersion(minimumSecure) : null;

  if (secure && compareVersions(oldest, secure) < 0) {
    return "SECURITY";
  }

  return oldest[0] === newest[0] && oldest[1] === newest[1] ? "PATCH" : "UPDATE";
}

/** The status of every component. The server does not know the dashboard's version, so it is added here. */
export function componentStatuses(
  versions: SystemVersions,
  dashboardVersion: string,
): ComponentStatus[] {
  return versions.components.map(({ component, latest, minimumSecure, releaseUrl, ...item }) => {
    const running = component === "DASHBOARD" ? [dashboardVersion] : item.running;

    return {
      component,
      running,
      latest: latest ?? null,
      releaseUrl: releaseUrl ?? null,
      state: updateState(running, latest, minimumSecure),
    };
  });
}

/** Components worth a notice on every page: minor, major and security updates, not plain patches. */
export function componentsToAnnounce(components: readonly ComponentStatus[]): ComponentStatus[] {
  return components.filter(({ state }) => state === "UPDATE" || state === "SECURITY");
}

/** Identifies a notice, so a dismissed one comes back for a newer or a security release. */
export function noticeKey({ component, latest, state }: ComponentStatus): string {
  return `${component}@${latest ?? ""}${state === "SECURITY" ? "!" : ""}`;
}

/** Plain text for bug reports. */
export function versionDetails(components: readonly ComponentStatus[]): string {
  return components
    .map(
      ({ component, running }) =>
        `${COMPONENT_LABELS[component]}: ${running.length > 0 ? running.join(", ") : "unknown"}`,
    )
    .join("\n");
}
