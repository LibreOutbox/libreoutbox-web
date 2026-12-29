import { describeDuration } from "@/lib/durations";
import { countConditions, predicateToTree } from "@/lib/predicates/tree";
import { OPERATOR_LABELS, type ComparisonPredicate } from "@/lib/predicates/types";

import type { StepConfig, Trigger } from "./definition";

function describeCondition(condition: unknown): string {
  if (
    typeof condition === "object" &&
    condition !== null &&
    "path" in condition &&
    "op" in condition
  ) {
    const comparison = condition as ComparisonPredicate;
    const value = comparison.value === undefined ? "" : ` ${JSON.stringify(comparison.value)}`;

    return `${comparison.path} ${OPERATOR_LABELS[comparison.op]}${value}`;
  }

  try {
    const count = countConditions(predicateToTree(condition as ComparisonPredicate));

    return count === 0 ? "No conditions yet" : `${count} conditions`;
  } catch {
    return "Custom condition";
  }
}

/** One-line description shown on a canvas node. */
export function summarizeStep(step: StepConfig): string {
  switch (step.type) {
    case "SEND_EMAIL":
      return step.template ? `Template ${step.template}` : "Choose a template";
    case "DELAY":
      return `Wait ${describeDuration(step.duration)}`;
    case "WAIT_FOR_EVENT":
      return step.event
        ? `${step.event} · up to ${describeDuration(step.timeout)}`
        : "Choose an event";
    case "CONDITION":
      return describeCondition(step.condition);
    case "WEBHOOK":
      return step.webhook ? `${step.method} ${step.webhook}` : "Choose an endpoint";
    case "UPDATE_CONTACT": {
      const changes = Object.keys(step.attributes).length;
      const parts = [
        changes > 0 ? `${changes} attribute${changes === 1 ? "" : "s"}` : null,
        step.subscribed === null ? null : step.subscribed ? "subscribe" : "unsubscribe",
      ];
      const text = parts.filter(Boolean).join(", ");

      return text ? `Set ${text}` : "No changes yet";
    }
    case "EXIT":
      return step.reason ? `Reason: ${step.reason}` : "End the run";
  }
}

export function summarizeTrigger(trigger: Trigger): string {
  switch (trigger.type) {
    case "EVENT":
      if (!trigger.event) {
        return "Choose an event";
      }

      return trigger.condition
        ? `When ${trigger.event} is tracked · ${describeCondition(trigger.condition)}`
        : `When ${trigger.event} is tracked`;
    case "MANUAL":
      return "Started from the API or dashboard";
    case "SCHEDULE":
      return `${trigger.cron || "No schedule"} (${trigger.timezone || "UTC"})`;
  }
}
