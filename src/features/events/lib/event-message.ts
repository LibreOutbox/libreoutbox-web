import type { TrackedEvent } from "../api/events";

/**
 * The email an event is about, or null. Only names reserved for LibreOutbox count: a "messageId" in
 * an app's own event can be the ID of anything.
 */
export function eventMessageId({ name, data }: Pick<TrackedEvent, "name" | "data">): string | null {
  const isReserved = name.startsWith("email.") || name.startsWith("contact.");
  const messageId = data.messageId;

  return isReserved && typeof messageId === "string" ? messageId : null;
}
