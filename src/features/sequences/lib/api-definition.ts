import { type Schema } from "@/lib/api/openapi";
import type { Predicate } from "@/lib/predicates/types";

import {
  REENTRY_MODES,
  WEBHOOK_METHODS,
  type Position,
  type Step,
  type Trigger,
  type WebhookMethod,
  type SequenceDefinition,
} from "./definition";

export type ApiSequenceDefinition = Schema<"SequenceDefinition">;
type ApiStep = Schema<"StepDefinition">;
type ApiTrigger = Schema<"TriggerDefinition">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPosition(value: unknown): value is Position {
  return isRecord(value) && typeof value.x === "number" && typeof value.y === "number";
}

function toTrigger(trigger: ApiTrigger): Trigger {
  switch (trigger.type) {
    case "EVENT":
      return trigger.condition
        ? {
            type: "EVENT",
            event: trigger.event ?? "",
            condition: toPredicate(trigger.condition),
          }
        : { type: "EVENT", event: trigger.event ?? "" };
    case "SCHEDULE":
      return {
        type: "SCHEDULE",
        cron: trigger.cron ?? "",
        timezone: trigger.timezone ?? "UTC",
        audienceId: trigger.audienceId ?? null,
      };
    case "MANUAL":
      return { type: "MANUAL" };
  }
}

function webhookMethod(value: string | null | undefined): WebhookMethod {
  return WEBHOOK_METHODS.find((method) => method === value) ?? "POST";
}

/** The API types predicates loosely; the builder validates them before saving. */
function toPredicate(value: ApiStep["condition"] | ApiTrigger["condition"]): Predicate {
  return (value ?? {}) as Predicate;
}

function toStep(step: ApiStep): Step {
  switch (step.type) {
    case "SEND_EMAIL":
      return {
        type: "SEND_EMAIL",
        template: step.template ?? "",
        next: step.next ?? undefined,
        failed: step.failed ?? undefined,
        suppressed: step.suppressed ?? undefined,
      };
    case "DELAY":
      return { type: "DELAY", duration: step.duration ?? "P1D", next: step.next ?? undefined };
    case "WAIT_FOR_EVENT":
      return {
        type: "WAIT_FOR_EVENT",
        event: step.event ?? "",
        timeout: step.timeout ?? "P7D",
        received: step.received ?? undefined,
        timedOut: step.timedOut ?? undefined,
      };
    case "CONDITION":
      return {
        type: "CONDITION",
        condition: toPredicate(step.condition),
        yes: step.yes ?? undefined,
        no: step.no ?? undefined,
      };
    case "WEBHOOK":
      return {
        type: "WEBHOOK",
        webhook: step.webhook ?? "",
        method: webhookMethod(step.method),
        next: step.next ?? undefined,
        failed: step.failed ?? undefined,
      };
    case "UPDATE_CONTACT":
      return {
        type: "UPDATE_CONTACT",
        attributes: step.attributes ?? {},
        subscribed: step.subscribed ?? null,
        next: step.next ?? undefined,
      };
    case "EXIT":
      return { type: "EXIT", reason: step.reason ?? undefined };
  }
}

/** Converts the API's flat step bags into the builder's typed definition. */
export function fromApiDefinition(definition: ApiSequenceDefinition): SequenceDefinition {
  const layout: Record<string, Position> = {};

  for (const [key, value] of Object.entries(definition.layout ?? {})) {
    if (isPosition(value)) {
      layout[key] = { x: value.x, y: value.y };
    }
  }

  return {
    trigger: toTrigger(definition.trigger),
    start: definition.start || null,
    reentry: REENTRY_MODES.find((mode) => mode === definition.reentry) ?? "ONCE",
    maxLifetime: definition.maxLifetime ?? null,
    steps: Object.fromEntries(
      Object.entries(definition.steps).map(([key, step]) => [key, toStep(step)]),
    ),
    layout,
  };
}

function withoutEmpty<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(
      ([, entry]) => entry !== undefined && entry !== null && entry !== "",
    ),
  ) as T;
}

/** Converts the builder's definition into the API shape, omitting empty and null values. */
export function toApiDefinition(definition: SequenceDefinition): ApiSequenceDefinition {
  return withoutEmpty({
    trigger: withoutEmpty({ ...definition.trigger }),
    start: definition.start ?? "",
    reentry: definition.reentry,
    maxLifetime: definition.maxLifetime ?? undefined,
    steps: Object.fromEntries(
      Object.entries(definition.steps).map(([key, step]) => [
        key,
        withoutEmpty({ ...step }) as ApiStep,
      ]),
    ),
    layout: definition.layout,
  });
}
