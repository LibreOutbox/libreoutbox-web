import Link from "next/link";

import type { TrackedEvent } from "../api/events";
import { eventMessageId } from "../lib/event-message";

/** An event's identifiers, the email it is about and its data. */
export function EventDetails({ event }: { event: TrackedEvent }) {
  const messageId = eventMessageId(event);

  return (
    <div className="space-y-3 px-4 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted-foreground">Event ID</dt>
        <dd className="font-mono text-xs break-all">{event.eventId}</dd>
        <dt className="text-muted-foreground">Correlation</dt>
        <dd className="font-mono text-xs break-all">{event.correlationKey ?? "—"}</dd>
        {messageId ? (
          <>
            <dt className="text-muted-foreground">Message</dt>
            <dd>
              <Link href={`/messages/${messageId}`} className="underline">
                View email
              </Link>
            </dd>
          </>
        ) : null}
      </dl>
      <pre className="overflow-auto rounded-md bg-muted p-3 text-xs">
        {JSON.stringify(event.data, null, 2)}
      </pre>
    </div>
  );
}
