"use client";

import { AlertTriangle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState } from "@/components/error-state";
import { InfoTip } from "@/components/info-tip";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import { getErrorMessage } from "@/lib/api/errors";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { formatDateTime, humanizeEnum } from "@/lib/format";

import {
  cancelMessage,
  recipientOf,
  useMessage,
  type MessageDetail as MessageDetailData,
} from "../api/messages";
import { describeErrorCode, eventDescription, STATUS_DESCRIPTIONS } from "../lib/message-codes";
import { describeTracking, eventSourceSuffix } from "../lib/tracking";
import { MessagePreviewCard } from "./message-preview-card";

function MessageProblem({ message }: { message: MessageDetailData }) {
  if (!message.errorCode) {
    return null;
  }

  const info = describeErrorCode(message.errorCode);

  return (
    <Alert variant={message.status === "QUEUED" ? "default" : "destructive"} className="mb-6">
      <AlertTriangle aria-hidden />
      <AlertTitle>{info.title}</AlertTitle>
      <AlertDescription>
        <p>{info.hint}</p>
        <p className="font-mono text-xs">{message.errorCode}</p>
        {info.renderError && message.templateId ? (
          <Link href={`/templates/${message.templateId}`} className="text-sm underline">
            Open the template
          </Link>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

export function MessageDetail({ id }: { id: string }) {
  const { data: message, error, mutate } = useMessage(id);
  const { can } = usePermissions();
  useRefetchOnFocus(mutate, message?.status === "SENT");

  async function cancel() {
    try {
      await cancelMessage(id);
      await mutate();
      toast.success("Message cancelled");
    } catch (cause) {
      toast.error(getErrorMessage(cause));
      throw cause;
    }
  }

  const back = (
    <Link href="/messages" className="inline-flex items-center gap-1 hover:text-foreground">
      <ArrowLeft className="size-3.5" aria-hidden /> Messages
    </Link>
  );

  if (error && !message) {
    return (
      <>
        <PageHeader title="Message" eyebrow={back} />
        <ErrorState error={error} onRetry={() => void mutate()} />
      </>
    );
  }

  if (!message) {
    return <Skeleton className="h-80" />;
  }

  const { events, deliveryAttempts: attempts } = message;

  return (
    <>
      <PageHeader
        eyebrow={back}
        title={
          <span className="flex items-center gap-3">
            {message.subject ?? `Message to ${recipientOf(message)}`}{" "}
            <StatusBadge status={message.status} />
            <InfoTip label="About this status">{STATUS_DESCRIPTIONS[message.status]}</InfoTip>
          </span>
        }
        description={<span className="font-mono">{message.id}</span>}
        actions={
          message.status === "QUEUED" && can("messages:send") ? (
            <ConfirmDialog
              trigger={<Button variant="outline">Cancel message</Button>}
              title="Cancel this message?"
              description="The queued email will not be sent. This cannot be undone."
              confirmLabel="Cancel message"
              destructive
              onConfirm={cancel}
            />
          ) : undefined
        }
      />
      <MessageProblem message={message} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">To</dt>
              <dd className="break-all">
                {message.contactId ? (
                  <Link href={`/contacts/${message.contactId}`} className="hover:underline">
                    {recipientOf(message)}
                  </Link>
                ) : (
                  recipientOf(message)
                )}
              </dd>
              <dt className="text-muted-foreground">Template</dt>
              <dd className="font-mono text-xs">
                {message.templateId ? (
                  <Link href={`/templates/${message.templateId}`} className="hover:underline">
                    {message.template}
                  </Link>
                ) : (
                  message.template
                )}
              </dd>
              <dt className="text-muted-foreground">Category</dt>
              <dd>{humanizeEnum(message.category)}</dd>
              <dt className="text-muted-foreground">Origin</dt>
              <dd>{humanizeEnum(message.origin)}</dd>
              <dt className="text-muted-foreground">Tracking</dt>
              <dd className="text-muted-foreground">{describeTracking(message)}</dd>
              {message.campaignId ? (
                <>
                  <dt className="text-muted-foreground">Campaign</dt>
                  <dd>
                    <Link href={`/campaigns/${message.campaignId}`} className="hover:underline">
                      View campaign
                    </Link>
                  </dd>
                </>
              ) : null}
              {message.idempotencyKey ? (
                <>
                  <dt className="text-muted-foreground">Idempotency key</dt>
                  <dd className="font-mono text-xs break-all">{message.idempotencyKey}</dd>
                </>
              ) : null}
              <dt className="text-muted-foreground">Created</dt>
              <dd>{formatDateTime(message.createdAt)}</dd>
              {message.expiresAt ? (
                <>
                  <dt className="text-muted-foreground">Expires</dt>
                  <dd>{formatDateTime(message.expiresAt)}</dd>
                </>
              ) : null}
              <dt className="text-muted-foreground">Sent</dt>
              <dd>{formatDateTime(message.sentAt)}</dd>
              <dt className="text-muted-foreground">Attempts</dt>
              <dd>
                {message.attempts}
                {message.nextAttemptAt ? (
                  <span className="text-muted-foreground">
                    {" "}
                    · next {formatDateTime(message.nextAttemptAt)}
                  </span>
                ) : null}
              </dd>
              {message.providerMessageId ? (
                <>
                  <dt className="text-muted-foreground">Provider ID</dt>
                  <dd className="font-mono text-xs break-all">{message.providerMessageId}</dd>
                </>
              ) : null}
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Lifecycle</CardTitle>
          </CardHeader>
          <CardContent>
            {events.length === 0 ? (
              <p className="text-sm text-muted-foreground">No lifecycle events yet.</p>
            ) : (
              <ol className="relative space-y-4 border-l pl-6">
                {events.map((event, index) => (
                  <li key={`${event.type}-${String(index)}`} className="relative">
                    <span
                      className="absolute top-1.5 -left-[29px] size-2.5 rounded-full border-2 border-background bg-brand"
                      aria-hidden
                    />
                    <p className="flex items-center gap-2 text-sm font-medium">
                      {humanizeEnum(event.type)}
                      {event.automated ? (
                        <Badge variant="outline" className="font-normal">
                          Privacy proxy
                        </Badge>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(event.occurredAt)} · {eventDescription(event)}
                      {eventSourceSuffix(event)}
                    </p>
                    {event.url ? (
                      <p className="mt-1 text-xs break-all text-muted-foreground">{event.url}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
        {attempts.length > 0 ? (
          <Card className="lg:col-start-2">
            <CardHeader>
              <CardTitle className="text-sm">Delivery attempts</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2 text-sm">
                {attempts.map((attempt) => (
                  <li
                    key={`${String(attempt.attempt)}-${attempt.createdAt}`}
                    className="flex flex-wrap items-baseline gap-2"
                  >
                    <span className="font-mono text-xs">#{attempt.attempt}</span>
                    <StatusBadge status={attempt.outcome} />
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(attempt.createdAt)}
                    </span>
                    {attempt.errorCode ? (
                      <span className="w-full font-mono text-xs text-muted-foreground">
                        {attempt.errorCode}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        ) : null}
        <div className="lg:col-span-2">
          <MessagePreviewCard messageId={message.id} />
        </div>
      </div>
    </>
  );
}
