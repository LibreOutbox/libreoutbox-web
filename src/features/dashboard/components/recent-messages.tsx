"use client";

import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { recipientOf, useMessages } from "@/features/messages/api/messages";
import { formatRelative } from "@/lib/format";

export function RecentMessages() {
  const { data } = useMessages({ size: 6 });

  if (!data) {
    return <Skeleton className="h-48" />;
  }

  if (data.items.length === 0) {
    return <p className="text-sm text-muted-foreground">No emails sent yet.</p>;
  }

  return (
    <ul className="divide-y">
      {data.items.map((message) => (
        <li
          key={message.id}
          className="flex min-h-10 items-center justify-between gap-3 py-2 text-sm"
        >
          <Link href={`/messages/${message.id}`} className="min-w-0 truncate hover:underline">
            {message.subject ?? recipientOf(message)}
            <span className="block truncate text-xs text-muted-foreground">
              {recipientOf(message)}
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge status={message.status} />
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {formatRelative(message.createdAt)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
