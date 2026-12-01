"use client";

import { Activity, Mail, MailCheck, Route, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LoadMoreButton } from "@/components/load-more-button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime, humanizeEnum } from "@/lib/format";

import { useContactActivity } from "../api/contacts";
import type { ContactActivity } from "../api/types";

const ICONS: Record<string, LucideIcon> = {
  message: Mail,
  message_event: MailCheck,
  event: Activity,
  sequence_run: Route,
};

/** Detail keys already shown as the entry's subject and template. */
const SHOWN_ELSEWHERE = new Set(["subject", "templateKey", "template"]);

function describeDetails(details: ContactActivity["details"]): string | null {
  const text = Object.entries(details)
    .filter(
      ([key, value]) =>
        !SHOWN_ELSEWHERE.has(key) &&
        value !== null &&
        value !== undefined &&
        typeof value !== "object",
    )
    .map(([key, value]) => `${key}: ${String(value as string | number | boolean)}`)
    .join(" · ");

  return text || null;
}

/** A contact's messages, message events, events and runs, newest first, with "Load more". */
export function ContactActivityTimeline({ contactId }: { contactId: string }) {
  const { items, hasMore, error, isLoading, isLoadingMore, loadMore, mutate } =
    useContactActivity(contactId);

  if (error && items.length === 0) {
    return <ErrorState error={error} onRetry={() => void mutate()} />;
  }

  if (isLoading && items.length === 0) {
    return <Skeleton className="h-40" aria-label="Loading activity" />;
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title="No activity yet"
        description="Messages, events and sequence runs appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <ol className="relative space-y-4 border-l pl-6">
        {items.map((item) => {
          const Icon = ICONS[item.type] ?? Activity;
          const details = describeDetails(item.details);

          return (
            <li key={`${item.type}-${item.id}`} className="relative">
              <span className="absolute top-0.5 -left-[33px] flex size-5 items-center justify-center rounded-full border bg-background">
                <Icon className="size-3" aria-hidden />
              </span>
              <p className="text-sm font-medium">
                {item.title || humanizeEnum(item.type.toUpperCase())}
              </p>
              <p className="text-xs text-muted-foreground">
                {humanizeEnum(item.type.toUpperCase())} · {formatDateTime(item.occurredAt)}
              </p>
              {item.messageId ? (
                <p className="mt-1 text-sm break-words">
                  <Link
                    href={`/messages/${item.messageId}`}
                    className="inline-flex min-h-10 items-center hover:underline sm:min-h-0"
                  >
                    {item.subject ?? "View email"}
                  </Link>
                  {item.templateKey ? (
                    <span className="ml-2 font-mono text-xs text-muted-foreground">
                      {item.templateKey}
                    </span>
                  ) : null}
                </p>
              ) : null}
              {details ? (
                <p className="mt-1 text-sm break-words text-muted-foreground">{details}</p>
              ) : null}
            </li>
          );
        })}
      </ol>
      <LoadMoreButton
        hasMore={hasMore}
        isLoading={isLoadingMore}
        onLoadMore={() => void loadMore()}
        label="Load older activity"
      />
    </div>
  );
}
