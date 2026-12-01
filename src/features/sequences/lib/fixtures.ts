import type { SequenceDefinition } from "./definition";

/** The example definition from the API contract. */
export function contractExample(): SequenceDefinition {
  return {
    trigger: { type: "EVENT", event: "user.signed_up" },
    start: "welcome",
    reentry: "ONCE",
    maxLifetime: "P30D",
    steps: {
      welcome: {
        type: "SEND_EMAIL",
        template: "welcome",
        next: "wait",
        failed: "end",
        suppressed: "end",
      },
      wait: { type: "DELAY", duration: "P2D", next: "check" },
      check: {
        type: "CONDITION",
        condition: { path: "contact.attributes.plan", op: "eq", value: "pro" },
        yes: "end",
        no: "nudge",
      },
      nudge: {
        type: "WAIT_FOR_EVENT",
        event: "plan.upgraded",
        timeout: "P7D",
        received: "thanks",
        timedOut: "notify",
      },
      notify: { type: "WEBHOOK", webhook: "crm", method: "POST", next: "end", failed: "end" },
      thanks: {
        type: "UPDATE_CONTACT",
        attributes: { upgraded: true },
        subscribed: null,
        next: "end",
      },
      end: { type: "EXIT", reason: "done" },
    },
    layout: { welcome: { x: 0, y: 0 } },
  };
}
