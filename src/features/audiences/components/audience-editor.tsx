"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { InfoTip } from "@/components/info-tip";
import { FormRootError } from "@/components/form/form-root-error";
import { NameKeyFields } from "@/components/form/name-key-fields";
import { SubmitButton } from "@/components/form/submit-button";
import { TextareaField } from "@/components/form/textarea-field";
import { PageHeader } from "@/components/page-header";
import { PredicateEditor } from "@/components/predicate-builder/predicate-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { getErrorMessage } from "@/lib/api/errors";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { useRevalidate } from "@/lib/api/swr";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { RESOURCE_KEY } from "@/lib/key-format";

import {
  AUDIENCES_PATH,
  createAudience,
  deleteAudience,
  updateAudience,
  type Audience,
} from "../api/audiences";
import {
  audienceFormSchema,
  toAudienceFormValues,
  toAudienceInput,
  type AudienceFormValues,
} from "../schemas/audience-schema";
import { AudienceContactsCard } from "./audience-contacts-card";
import { AudienceEstimateCard } from "./audience-estimate-card";

type AudienceEditorProps = { audience?: Audience; onSaved?: (audience: Audience) => void };

/** Create or edit an audience: a saved predicate over contact fields with a live estimate. */
export function AudienceEditor({ audience, onSaved }: AudienceEditorProps) {
  const router = useRouter();
  const revalidate = useRevalidate();
  const { can } = usePermissions();
  const readOnly = !can("audiences:write");
  const form = useForm<AudienceFormValues>({
    resolver: zodResolver(audienceFormSchema),
    defaultValues: toAudienceFormValues(audience),
  });
  const definition = useWatch({ control: form.control, name: "definition" });
  const definitionValid = useWatch({ control: form.control, name: "definitionValid" });

  async function save(values: AudienceFormValues) {
    try {
      const input = toAudienceInput(values);
      const saved = audience
        ? await updateAudience(audience.id, { ...input, description: input.description ?? "" })
        : await createAudience(input);
      await revalidate(AUDIENCES_PATH);
      toast.success(audience ? "Audience saved" : "Audience created");
      form.reset(toAudienceFormValues(saved));

      if (audience) {
        onSaved?.(saved);
      } else {
        router.push(`/audiences/${saved.id}`);
      }
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["key", "name", "description", "definition"]);
    }
  }

  async function toggleArchived() {
    if (!audience) {
      return;
    }

    try {
      const saved = await updateAudience(audience.id, { archived: !audience.archivedAt });
      await revalidate(AUDIENCES_PATH);
      toast.success(saved.archivedAt ? "Audience archived" : "Audience restored");
      onSaved?.(saved);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  async function remove() {
    if (!audience) {
      return;
    }

    try {
      await deleteAudience(audience.id);
      await revalidate(AUDIENCES_PATH);
      toast.success("Audience deleted");
      router.push("/audiences");
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(save)}>
      <PageHeader
        eyebrow={
          <Link href="/audiences" className="inline-flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="size-3.5" aria-hidden /> Audiences
          </Link>
        }
        title={
          audience
            ? audience.archivedAt
              ? `${audience.name} (archived)`
              : audience.name
            : "New audience"
        }
        description={audience ? <span className="font-mono">{audience.key}</span> : undefined}
        actions={
          readOnly ? null : (
            <>
              {audience ? (
                <Button type="button" variant="outline" onClick={() => void toggleArchived()}>
                  {audience.archivedAt ? "Unarchive" : "Archive"}
                </Button>
              ) : null}
              {audience ? (
                <ConfirmDialog
                  trigger={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Delete audience"
                      title="Delete audience"
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  }
                  title="Delete this audience?"
                  description="Campaigns and scheduled sequences that target it can no longer run. Contacts are not affected."
                  confirmLabel="Delete audience"
                  destructive
                  onConfirm={remove}
                />
              ) : null}
              <SubmitButton pending={form.formState.isSubmitting}>
                {audience ? "Save audience" : "Create audience"}
              </SubmitButton>
            </>
          )
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardContent>
              <fieldset disabled={readOnly} className="contents">
                <FieldGroup>
                  <NameKeyFields
                    form={form}
                    nameField="name"
                    keyField="key"
                    format={RESOURCE_KEY}
                    linked={!audience}
                    namePlaceholder="Pro customers"
                    keyPlaceholder="pro-customers"
                  />
                  <TextareaField
                    control={form.control}
                    name="description"
                    label="Description"
                    rows={2}
                  />
                </FieldGroup>
              </fieldset>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1 text-sm">
                Who is in this audience <InfoTip term="predicate" label="About conditions" />
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Controller
                control={form.control}
                name="definition"
                render={({ field }) => (
                  <PredicateEditor
                    defaultValue={field.value}
                    scopes={["contact"]}
                    onChange={(predicate, valid) => {
                      field.onChange(predicate);
                      form.setValue("definitionValid", valid, {
                        shouldValidate: form.formState.isSubmitted,
                      });
                    }}
                  />
                )}
              />
              <FieldError
                errors={[form.formState.errors.definitionValid, form.formState.errors.definition]}
              />
            </CardContent>
          </Card>
          <FormRootError message={form.formState.errors.root?.server?.message} />
          {audience ? <AudienceContactsCard audienceId={audience.id} /> : null}
        </div>
        <div>
          <AudienceEstimateCard definition={definitionValid ? definition : null} />
        </div>
      </div>
    </form>
  );
}
