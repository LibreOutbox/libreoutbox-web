import {
  Clock,
  Flag,
  GitBranch,
  Hourglass,
  Mail,
  UserPen,
  Webhook,
  Zap,
  type LucideIcon,
} from "lucide-react";

import type { StepType } from "../lib/definition";

export const STEP_ICONS: Record<StepType, LucideIcon> = {
  SEND_EMAIL: Mail,
  DELAY: Clock,
  WAIT_FOR_EVENT: Hourglass,
  CONDITION: GitBranch,
  WEBHOOK: Webhook,
  UPDATE_CONTACT: UserPen,
  EXIT: Flag,
};

export const TRIGGER_ICON = Zap;
