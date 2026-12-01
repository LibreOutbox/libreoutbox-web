import type { StatusTone } from "@/components/status-badge";
import { humanizeEnum } from "@/lib/format";

import type { SequenceRunSummary } from "../api/sequences";

type RunStatus = SequenceRunSummary["status"];

/**
 * How a run status reads. A run that reaches an Exit step ends normally (the exit reason says
 * which way), so it reads as completed, like a run that reaches a step without a next branch.
 */
export function runStatusLabel(status: RunStatus): string {
  return status === "EXITED" ? "Completed at exit" : humanizeEnum(status);
}

export function runStatusTone(status: RunStatus): StatusTone | undefined {
  return status === "EXITED" ? "success" : undefined;
}
