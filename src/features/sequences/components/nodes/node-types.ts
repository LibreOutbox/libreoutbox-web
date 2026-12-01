import type { NodeTypes } from "@xyflow/react";

import { StepNode } from "./step-node";
import { TriggerNode } from "./trigger-node";

/** One node type per step type (sharing the step node component) plus the trigger. Module scope keeps it stable. */
export const NODE_TYPES: NodeTypes = {
  TRIGGER: TriggerNode,
  SEND_EMAIL: StepNode,
  DELAY: StepNode,
  WAIT_FOR_EVENT: StepNode,
  CONDITION: StepNode,
  WEBHOOK: StepNode,
  UPDATE_CONTACT: StepNode,
  EXIT: StepNode,
};
