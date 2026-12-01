"use client";

import { Trash2, X } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import type { StepConfig } from "@/features/sequences/lib/definition";
import { STEP_CATALOG } from "@/features/sequences/lib/step-catalog";
import type { ValidationIssue } from "@/features/sequences/lib/validation";
import { STEP_ICONS } from "../step-icons";
import { ConditionStepForm } from "./condition-step-form";
import { DelayStepForm } from "./delay-step-form";
import { ExitStepForm } from "./exit-step-form";
import { SendEmailStepForm } from "./send-email-step-form";
import { StepKeyField } from "./step-key-field";
import { UpdateContactStepForm } from "./update-contact-step-form";
import { WaitForEventStepForm } from "./wait-for-event-step-form";
import { WebhookStepForm } from "./webhook-step-form";

type StepInspectorProps = {
  stepKey: string;
  config: StepConfig;
  otherKeys: readonly string[];
  issues: readonly ValidationIssue[];
  readOnly: boolean;
  onChange: (config: StepConfig) => void;
  onRename: (key: string) => void;
  onDelete: () => void;
  onClose: () => void;
  /** Extra fields after the step's own form, for example where its branches continue. */
  children?: ReactNode;
};

function StepForm({
  config,
  onChange,
}: {
  config: StepConfig;
  onChange: (config: StepConfig) => void;
}) {
  switch (config.type) {
    case "SEND_EMAIL":
      return <SendEmailStepForm config={config} onChange={onChange} />;
    case "DELAY":
      return <DelayStepForm config={config} onChange={onChange} />;
    case "WAIT_FOR_EVENT":
      return <WaitForEventStepForm config={config} onChange={onChange} />;
    case "CONDITION":
      return <ConditionStepForm config={config} onChange={onChange} />;
    case "WEBHOOK":
      return <WebhookStepForm config={config} onChange={onChange} />;
    case "UPDATE_CONTACT":
      return <UpdateContactStepForm config={config} onChange={onChange} />;
    case "EXIT":
      return <ExitStepForm config={config} onChange={onChange} />;
  }
}

export function StepInspector({
  stepKey,
  config,
  otherKeys,
  issues,
  readOnly,
  onChange,
  onRename,
  onDelete,
  onClose,
  children,
}: StepInspectorProps) {
  const Icon = STEP_ICONS[config.type];

  return (
    <section aria-label={`Edit step ${stepKey}`} className="space-y-4">
      <div className="flex items-center gap-2">
        <Icon className="size-4 text-brand" aria-hidden />
        <h2 className="flex-1 text-sm font-semibold">{STEP_CATALOG[config.type].label}</h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Close inspector"
          onClick={onClose}
        >
          <X aria-hidden />
        </Button>
      </div>
      <fieldset disabled={readOnly} className="space-y-4">
        <StepKeyField key={stepKey} stepKey={stepKey} otherKeys={otherKeys} onRename={onRename} />
        <Separator />
        <StepForm config={config} onChange={onChange} />
        {children}
      </fieldset>
      {issues.length > 0 ? (
        <ul
          className="space-y-1 rounded-md border border-destructive/30 bg-destructive/5 p-2 text-xs"
          aria-label="Step issues"
        >
          {issues.map((issue) => (
            <li
              key={`${issue.path}-${issue.message}`}
              className={
                issue.severity === "error"
                  ? "text-destructive"
                  : "text-warning-foreground dark:text-warning"
              }
            >
              {issue.message}
            </li>
          ))}
        </ul>
      ) : null}
      {readOnly ? null : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-destructive"
          onClick={onDelete}
        >
          <Trash2 data-icon="inline-start" aria-hidden />
          Delete step
        </Button>
      )}
    </section>
  );
}
