import type { StepType } from "./definition";

export const STEP_CATALOG: Record<StepType, { label: string; description: string }> = {
  SEND_EMAIL: { label: "Send email", description: "Send a published template to the contact." },
  DELAY: { label: "Delay", description: "Wait for a fixed time before continuing." },
  WAIT_FOR_EVENT: {
    label: "Wait for event",
    description: "Pause until an event arrives or a timeout passes.",
  },
  CONDITION: { label: "Condition", description: "Branch on contact, event or run data." },
  WEBHOOK: { label: "Webhook", description: "Call one of your webhook endpoints." },
  UPDATE_CONTACT: { label: "Update contact", description: "Set attributes or the subscription." },
  EXIT: { label: "Exit", description: "End the run with a reason." },
};

export const STEP_DRAG_TYPE = "application/x-libreoutbox-step";
