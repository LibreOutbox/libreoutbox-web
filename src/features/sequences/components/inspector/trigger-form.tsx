"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";

import { SelectField } from "@/components/form/select-field";
import { TextField } from "@/components/form/text-field";
import { PredicateEditor } from "@/components/predicate-builder/predicate-editor";
import { Button } from "@/components/ui/button";
import {
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { EVENT_NAME, sanitizeKey } from "@/lib/key-format";
import { InfoTip } from "@/components/info-tip";
import { NewTabLink } from "@/components/new-tab-link";
import { useAudiences } from "@/features/audiences/api/audiences";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import { CRON_PRESETS } from "@/lib/cron";
import type { Predicate } from "@/lib/predicates/types";
import { browserTimezone, timezoneOptions } from "@/lib/timezones";

import type { Trigger } from "@/features/sequences/lib/definition";
import { useFormSync } from "@/features/sequences/hooks/use-form-sync";
import { triggerSchema, type TriggerValues } from "@/features/sequences/schemas/step-schemas";

const TYPE_OPTIONS = [
  { value: "EVENT", label: "Event" },
  { value: "MANUAL", label: "Manual (API or dashboard)" },
  { value: "SCHEDULE", label: "Schedule" },
];

function toValues(trigger: Trigger): TriggerValues {
  return {
    type: trigger.type,
    event: trigger.type === "EVENT" ? trigger.event : "",
    cron: trigger.type === "SCHEDULE" ? trigger.cron : "0 0 9 * * MON",
    timezone: trigger.type === "SCHEDULE" ? trigger.timezone : browserTimezone(),
    audienceId: trigger.type === "SCHEDULE" ? (trigger.audienceId ?? "") : "",
    condition: trigger.type === "EVENT" ? (trigger.condition ?? {}) : {},
    conditionValid: true,
  };
}

/**
 * The trigger's condition: none when the editor is empty. Unparseable JSON (`null`) becomes an empty
 * predicate, which validation reports, so a typing mistake never silently removes the condition.
 */
function toCondition(predicate: Predicate | null): Predicate | undefined {
  if (predicate === null) {
    return {};
  }

  return Object.keys(predicate).length > 0 ? predicate : undefined;
}

export function toTrigger(values: TriggerValues): Trigger {
  switch (values.type) {
    case "EVENT": {
      const condition = toCondition(values.condition);

      return condition
        ? { type: "EVENT", event: values.event, condition }
        : { type: "EVENT", event: values.event };
    }
    case "MANUAL":
      return { type: "MANUAL" };
    case "SCHEDULE":
      return {
        type: "SCHEDULE",
        cron: values.cron,
        timezone: values.timezone,
        audienceId: values.audienceId || null,
      };
  }
}

export function TriggerForm({
  trigger,
  onChange,
}: {
  trigger: Trigger;
  onChange: (trigger: Trigger) => void;
}) {
  const { data: audiences, mutate: refreshAudiences } = useAudiences();
  const form = useForm<TriggerValues>({
    resolver: zodResolver(triggerSchema),
    mode: "onChange",
    defaultValues: toValues(trigger),
  });
  const type = useWatch({ control: form.control, name: "type" });
  const audienceOptions = (audiences?.items ?? []).map((audience) => ({
    value: audience.id,
    label: audience.name,
  }));

  useFormSync(form, (values) => {
    onChange(toTrigger(values));
  });
  useRefetchOnFocus(refreshAudiences, type === "SCHEDULE");

  return (
    <FieldGroup>
      <SelectField
        control={form.control}
        name="type"
        label="Start the sequence"
        options={TYPE_OPTIONS}
      />
      {type === "EVENT" ? (
        <>
          <TextField
            control={form.control}
            name="event"
            label="Event name"
            placeholder="user.signed_up"
            description="Starts a run each time it is tracked for a contact."
            inputClassName="font-mono"
            autoCapitalize="none"
            spellCheck={false}
            transform={(value) => sanitizeKey(value, EVENT_NAME)}
          />
          <FieldSet>
            <FieldLegend variant="label">Only start when (optional)</FieldLegend>
            <FieldDescription>
              Conditions on the contact or the event’s data, checked once when the event is tracked.
              Without any, every event can start a run. For example, use “Contact subscribed equals
              true” for marketing emails.{" "}
              <InfoTip term="triggerCondition" label="What happens when it matches or not" />
            </FieldDescription>
            <Controller
              control={form.control}
              name="condition"
              render={({ field }) => (
                <PredicateEditor
                  defaultValue={field.value}
                  scopes={["contact", "event"]}
                  onChange={(predicate, valid) => {
                    form.setValue("conditionValid", valid, { shouldValidate: true });
                    field.onChange(predicate);
                  }}
                />
              )}
            />
            <FieldError errors={[form.formState.errors.conditionValid]} />
          </FieldSet>
        </>
      ) : null}
      {type === "MANUAL" ? (
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          Started from the API or the runs page.
          <InfoTip term="manualTrigger" label="About manual starts" />
        </p>
      ) : null}
      {type === "SCHEDULE" ? (
        <>
          <TextField
            control={form.control}
            name="cron"
            label="Cron (6 fields)"
            description="second minute hour day month weekday"
          />
          <div className="flex flex-wrap gap-1">
            {CRON_PRESETS.map((preset) => (
              <Button
                key={preset.cron}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  form.setValue("cron", preset.cron, { shouldValidate: true, shouldDirty: true });
                }}
              >
                {preset.label}
              </Button>
            ))}
          </div>
          <SelectField
            control={form.control}
            name="timezone"
            label="Timezone"
            options={timezoneOptions(trigger.type === "SCHEDULE" ? trigger.timezone : undefined)}
          />
          <SelectField
            control={form.control}
            name="audienceId"
            label="Audience"
            placeholder="No audience (no contacts)"
            options={audienceOptions}
            description={
              <>
                Runs start for every contact in it.{" "}
                <NewTabLink href="/audiences/new">Create an audience</NewTabLink>
              </>
            }
          />
        </>
      ) : null}
    </FieldGroup>
  );
}
