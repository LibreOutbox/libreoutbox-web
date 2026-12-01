import type { MessageDetail } from "../api/messages";

type TrackingMode = MessageDetail["openTracking"];
type MessageEvent = MessageDetail["events"][number];

const MODE_LABELS: Record<TrackingMode, string> = {
  NONE: "off",
  LIBREOUTBOX: "LibreOutbox",
  PROVIDER: "provider",
};

/** How a message's opens and clicks are tracked, e.g. "Opens: LibreOutbox · Clicks: off". */
export function describeTracking(
  message: Pick<MessageDetail, "openTracking" | "clickTracking">,
): string {
  if (message.openTracking === "NONE" && message.clickTracking === "NONE") {
    return "Not tracked";
  }

  return `Opens: ${MODE_LABELS[message.openTracking]} · Clicks: ${MODE_LABELS[message.clickTracking]}`;
}

const ENGAGEMENT_EVENTS = new Set<MessageEvent["type"]>(["OPENED", "CLICKED"]);

/** Who observed an open or click, appended to the event's line; empty for other events. */
export function eventSourceSuffix(event: Pick<MessageEvent, "type" | "source">): string {
  if (!ENGAGEMENT_EVENTS.has(event.type)) {
    return "";
  }

  return event.source === "PROVIDER" ? " · reported by the provider" : " · tracked by LibreOutbox";
}
