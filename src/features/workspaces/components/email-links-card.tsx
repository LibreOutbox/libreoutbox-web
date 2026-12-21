"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch, type UseFormSetError } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { DocsLink } from "@/components/docs-link";
import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { InfoTip } from "@/components/info-tip";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { DOCS_PAGES } from "@/lib/docs";

import { updateWorkspace, type Workspace } from "../api/workspaces";
import {
  changedEmailLinks,
  EMAIL_LINK_FIELDS,
  emailLinkErrorMessage,
  emailLinkFieldOf,
  fallbackEmailLinkTemplate,
  introducedUnsubscribeAttributes,
  toEmailLinkValues,
  type EmailLinkField as EmailLinkFieldName,
} from "../lib/email-links";
import { emailLinksSchema, type EmailLinksFormValues } from "../schemas/workspace-schemas";
import { EmailLinkField } from "./email-link-field";

const FORM_FIELDS = EMAIL_LINK_FIELDS.map((field) => `links.${field}` as const);

const LINKS: Record<EmailLinkFieldName, { label: string; about: string }> = {
  oneClickUnsubscribeUrl: {
    label: "One-click unsubscribe",
    about:
      "The List-Unsubscribe header URL that mail apps call (POST) when someone presses their unsubscribe button. With {token}, forward it to POST /api/u/{token}.",
  },
  unsubscribeUrl: {
    label: "Unsubscribe link",
    about:
      "The link people click in the email body ({{unsubscribeUrl}}). When empty, it uses the one-click unsubscribe URL, then the default. With {token}, forward it to GET and POST /api/u/{token}.",
  },
  openTrackingUrl: {
    label: "Open tracking",
    about: "The invisible image that records opens. Forward it to GET /api/t/o/{token}.",
  },
  clickTrackingUrl: {
    label: "Click tracking",
    about:
      "The redirect that records a click before opening the destination. {index} is the link's position in the email. Forward it to GET /api/t/c/{token}/{index}.",
  },
  providerFeedbackUrl: {
    label: "Delivery feedback",
    about:
      "The webhook URL shown when you set up delivery feedback for a provider such as Brevo. Forward it to POST /api/v1/provider-feedback/{token}. Issue a new provider URL after changing it.",
  },
};

/** `the attribute "a"` or `the attributes "a" and "b"`, for the confirmation. */
function attributeList(keys: string[]): string {
  const quoted = keys.map((key) => `"${key}"`);

  return quoted.length > 1
    ? `the attributes ${quoted.slice(0, -1).join(", ")} and ${quoted.at(-1) ?? ""}`
    : `the attribute ${quoted.join("")}`;
}

function toValues(workspace: Workspace): EmailLinksFormValues {
  return { links: toEmailLinkValues(workspace.links) };
}

type EmailLinksCardProps = {
  workspace: Workspace;
  onSaved: (workspace: Workspace) => void;
};

/** Per-workspace templates of the unsubscribe, tracking and delivery feedback links. */
export function EmailLinksCard({ workspace, onSaved }: EmailLinksCardProps) {
  const { can } = usePermissions();
  const readOnly = !can("workspace:manage");
  const form = useForm<EmailLinksFormValues>({
    resolver: zodResolver(emailLinksSchema),
    defaultValues: toValues(workspace),
  });
  const links = useWatch({ control: form.control, name: "links" });
  const saved = toEmailLinkValues(workspace.links);
  const changes = changedEmailLinks(saved, links);
  const changed = Object.keys(changes).length > 0;
  const anyCustom = EMAIL_LINK_FIELDS.some((field) => links[field].trim() !== "");
  const [confirming, setConfirming] = useState<{
    values: EmailLinksFormValues;
    attributes: string[];
  } | null>(null);

  /** Shows the friendly message of a known link error code instead of the server's text. */
  const setFriendlyError: UseFormSetError<EmailLinksFormValues> = (name, error, options) => {
    const field = emailLinkFieldOf(name);
    const message = field && error.type ? emailLinkErrorMessage(field, error.type) : null;

    form.setError(name, message ? { ...error, message } : error, options);
  };

  function reset(field: EmailLinkFieldName) {
    form.setValue(`links.${field}`, "", { shouldDirty: true, shouldValidate: true });
  }

  /** Asks first when an unsubscribe link starts reading a contact attribute. */
  async function submit(values: EmailLinksFormValues) {
    const attributes = introducedUnsubscribeAttributes(saved, values.links);

    if (attributes.length > 0) {
      setConfirming({ values, attributes });

      return;
    }

    await save(values);
  }

  async function save(values: EmailLinksFormValues) {
    const update = changedEmailLinks(saved, values.links);

    try {
      const result = await updateWorkspace(workspace.id, { links: update });
      form.reset(toValues(result));
      onSaved(result);
      toast.success("Email links saved");
    } catch (error) {
      applyServerFieldErrors(error, setFriendlyError, FORM_FIELDS);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1 text-base">
          Email links
          <InfoTip label="About email links">
            Forward token links to the matching LibreOutbox endpoint. For unsubscribe links with a
            contact attribute, your app handles the request and updates the contact&apos;s consent
            in LibreOutbox; when the link also carries {"{token}"}, you can instead forward it to
            POST /api/u/{"{token}"}. Use a domain you control.
          </InfoTip>
        </CardTitle>
        <CardDescription>
          Use your own domain for unsubscribe, tracking and delivery feedback links.{" "}
          <DocsLink
            page={DOCS_PAGES.publishPaths}
            className="whitespace-nowrap underline underline-offset-4"
          >
            How to forward them
          </DocsLink>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <FieldGroup className="max-w-3xl gap-6">
            <p className="text-sm text-muted-foreground">
              If your app manages unsubscribes, add a contact attribute such as{" "}
              <code className="break-all">{"{contact.attributes.preferenceKey}"}</code> to the
              unsubscribe links, instead of or next to {"{token}"}. Use an opaque opt-out key. When
              a contact has no usable value, marketing emails to it fail and transactional emails
              omit any unresolved links. Add <code>{"{message.id}"}</code> to identify the email.
              This UUID is visible to recipients. Never use it to authorize an unsubscribe.
            </p>
            {EMAIL_LINK_FIELDS.map((field) => (
              <EmailLinkField
                key={field}
                control={form.control}
                field={field}
                label={LINKS[field].label}
                about={LINKS[field].about}
                fallbackTemplate={fallbackEmailLinkTemplate(field, links, workspace.linkDefaults)}
                readOnly={readOnly}
                onReset={() => {
                  reset(field);
                }}
              />
            ))}
            <FormRootError message={form.formState.errors.root?.server?.message} />
            {readOnly ? (
              <p className="text-sm text-muted-foreground">Only owners can change email links.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                <SubmitButton pending={form.formState.isSubmitting} disabled={!changed}>
                  Save links
                </SubmitButton>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!anyCustom || form.formState.isSubmitting}
                  onClick={() => {
                    for (const field of EMAIL_LINK_FIELDS) {
                      reset(field);
                    }
                  }}
                >
                  <RotateCcw data-icon="inline-start" aria-hidden />
                  Reset all to default
                </Button>
              </div>
            )}
          </FieldGroup>
        </form>
        <ConfirmDialog
          open={confirming !== null}
          onOpenChange={(open) => {
            if (!open) {
              setConfirming(null);
            }
          }}
          title="Unsubscribe links will use a contact attribute"
          description={`Subscribed contacts without ${attributeList(confirming?.attributes ?? [])} will not receive marketing email until it is set. Transactional emails to them are sent without the unsubscribe header and link.`}
          confirmLabel="Save links"
          onConfirm={() => (confirming ? save(confirming.values) : Promise.resolve())}
        />
      </CardContent>
    </Card>
  );
}
