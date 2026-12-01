"use client";

import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Can } from "@/components/can";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState } from "@/components/error-state";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { formatDateTime } from "@/lib/format";

import { CONTACTS_PATH, deleteContact, useContact } from "../api/contacts";
import { ContactActivityTimeline } from "./contact-activity-timeline";
import { ContactFormDialog } from "./contact-form-dialog";

function formatAttribute(value: unknown) {
  return typeof value === "string" ? value : JSON.stringify(value);
}

export function ContactDetail({ id }: { id: string }) {
  const revalidate = useRevalidate();
  const router = useRouter();
  const { data: contact, error, isLoading, mutate } = useContact(id);

  async function remove() {
    try {
      await deleteContact(id);
      await revalidate(CONTACTS_PATH);
      toast.success("Contact erased");
      router.push("/contacts");
    } catch (cause) {
      toast.error(getErrorMessage(cause));
      throw cause;
    }
  }

  const back = (
    <Link href="/contacts" className="inline-flex items-center gap-1 hover:text-foreground">
      <ArrowLeft className="size-3.5" aria-hidden /> Contacts
    </Link>
  );

  if (error && !contact) {
    return (
      <>
        <PageHeader title="Contact" eyebrow={back} />
        <ErrorState error={error} onRetry={() => void mutate()} />
      </>
    );
  }

  if (isLoading || !contact) {
    return <Skeleton className="h-96" />;
  }

  const attributes = Object.entries(contact.attributes);

  return (
    <>
      <PageHeader
        eyebrow={back}
        title={contact.email}
        description={contact.externalId ? `External ID ${contact.externalId}` : undefined}
        actions={
          <Can permission="contacts:write">
            <ContactFormDialog
              contact={contact}
              onSaved={() => void mutate()}
              trigger={
                <Button variant="outline">
                  <Pencil data-icon="inline-start" aria-hidden />
                  Edit
                </Button>
              }
            />
            <ConfirmDialog
              trigger={
                <Button variant="outline" className="text-destructive">
                  <Trash2 data-icon="inline-start" aria-hidden />
                  Erase
                </Button>
              }
              title="Erase this contact?"
              description="The contact and its personal data are deleted permanently (GDPR erasure). Anonymous statistics are kept. This cannot be undone."
              confirmLabel="Erase contact"
              destructive
              onConfirm={remove}
            />
          </Can>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <StatusBadge status={contact.status} />
                </dd>
                <dt className="text-muted-foreground">Marketing</dt>
                <dd>
                  <StatusBadge status={contact.subscribed ? "SUBSCRIBED" : "UNSUBSCRIBED"} />
                </dd>
                <dt className="text-muted-foreground">Added</dt>
                <dd>{formatDateTime(contact.createdAt)}</dd>
                <dt className="text-muted-foreground">Updated</dt>
                <dd>{formatDateTime(contact.updatedAt)}</dd>
              </dl>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Attributes</CardTitle>
            </CardHeader>
            <CardContent>
              {attributes.length === 0 ? (
                <p className="text-sm text-muted-foreground">No attributes.</p>
              ) : (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  {attributes.map(([key, value]) => (
                    <div key={key} className="contents">
                      <dt className="font-mono text-xs text-muted-foreground">{key}</dt>
                      <dd className="font-mono text-xs break-all">{formatAttribute(value)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ContactActivityTimeline contactId={contact.id} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
