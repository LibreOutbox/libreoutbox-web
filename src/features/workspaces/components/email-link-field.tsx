"use client";

import { CircleAlert, CircleCheck, RotateCcw } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Controller, type Control } from "react-hook-form";

import { InfoTip } from "@/components/info-tip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import {
  buildEmailLinkExample,
  EMAIL_LINK_PLACEHOLDERS,
  type EmailLinkField as EmailLinkFieldName,
} from "../lib/email-links";
import type { EmailLinksFormValues } from "../schemas/workspace-schemas";

type EmailLinkFieldProps = {
  control: Control<EmailLinksFormValues>;
  field: EmailLinkFieldName;
  label: string;
  /** Tooltip content: what the link is for. */
  about: ReactNode;
  /** The template used while the field is empty (the default, or a fallback link). */
  fallbackTemplate: string;
  readOnly: boolean;
  onReset: () => void;
};

/**
 * One email link template: the input (with the template used when it is empty as placeholder), the
 * placeholders it needs and whether they are present, and an example link built from it.
 */
export function EmailLinkField({
  control,
  field,
  label,
  about,
  fallbackTemplate,
  readOnly,
  onReset,
}: EmailLinkFieldProps) {
  const id = useId();
  const placeholdersId = `${id}-placeholders`;
  const exampleId = `${id}-example`;
  const errorId = `${id}-error`;
  const placeholders = EMAIL_LINK_PLACEHOLDERS[field];

  return (
    <Controller
      control={control}
      name={`links.${field}`}
      render={({ field: input, fieldState }) => {
        const custom = input.value.trim();
        const template = custom || fallbackTemplate;

        return (
          <Field data-invalid={fieldState.invalid || undefined} className="gap-2">
            <div className="flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1">
              <div className="flex items-center gap-1">
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                <InfoTip label={`About the ${label.toLowerCase()} link`}>
                  {about}
                  <span className="mt-1 block">
                    Needs {placeholders.join(" and ")} exactly once, in the path or query.
                  </span>
                </InfoTip>
              </div>
              <Badge variant={custom ? "outline" : "secondary"}>
                {custom ? "Custom" : "Default"}
              </Badge>
              {custom && !readOnly ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="ml-auto text-muted-foreground"
                  onClick={onReset}
                >
                  <RotateCcw data-icon="inline-start" aria-hidden />
                  Reset to default
                  <span className="sr-only">: {label}</span>
                </Button>
              ) : null}
            </div>
            <Input
              id={id}
              type="url"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={fallbackTemplate}
              readOnly={readOnly}
              className="font-mono text-xs md:text-xs"
              name={input.name}
              ref={input.ref}
              value={input.value}
              onChange={input.onChange}
              onBlur={input.onBlur}
              aria-invalid={fieldState.invalid || undefined}
              aria-describedby={[placeholdersId, fieldState.error ? errorId : null, exampleId]
                .filter(Boolean)
                .join(" ")}
            />
            <FieldError id={errorId} errors={[fieldState.error]} />
            <div className="space-y-1 text-xs text-muted-foreground">
              <p id={placeholdersId} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Requires</span>
                {placeholders.map((placeholder) => {
                  const present = template.includes(placeholder);

                  return (
                    <span
                      key={placeholder}
                      className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5"
                    >
                      {present ? (
                        <CircleCheck className="size-3 text-primary" aria-hidden />
                      ) : (
                        <CircleAlert className="size-3 text-destructive" aria-hidden />
                      )}
                      <code className="font-mono text-foreground">{placeholder}</code>
                      {present ? (
                        <span className="sr-only">(included)</span>
                      ) : (
                        <span className="text-destructive">missing</span>
                      )}
                    </span>
                  );
                })}
              </p>
              <p id={exampleId} className="min-w-0">
                <span>Example: </span>
                <code className="font-mono break-all text-foreground">
                  {buildEmailLinkExample(template)}
                </code>
              </p>
            </div>
          </Field>
        );
      }}
    />
  );
}
