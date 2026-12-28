import { StatusBadge, type StatusTone } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { COMPONENT_LABELS, type ComponentStatus, type UpdateState } from "../lib/versions";

const STATES: Record<UpdateState, { label: string; tone: StatusTone }> = {
  UNKNOWN: { label: "Unknown", tone: "neutral" },
  UP_TO_DATE: { label: "Up to date", tone: "success" },
  PATCH: { label: "Patch available", tone: "info" },
  UPDATE: { label: "Update available", tone: "warning" },
  SECURITY: { label: "Security update", tone: "danger" },
};

export function VersionsTable({ components }: { components: readonly ComponentStatus[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Component</TableHead>
          <TableHead>Running</TableHead>
          <TableHead>Latest</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {components.map(({ component, running, latest, releaseUrl, state }) => (
          <TableRow key={component}>
            <TableCell className="font-medium">{COMPONENT_LABELS[component]}</TableCell>
            <TableCell>{running.length > 0 ? running.join(", ") : "Unknown"}</TableCell>
            <TableCell>
              {latest && releaseUrl ? (
                <a
                  href={releaseUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={`${COMPONENT_LABELS[component]} ${latest} release notes (opens in a new tab)`}
                  className="underline underline-offset-4"
                >
                  {latest}
                </a>
              ) : (
                (latest ?? "Unknown")
              )}
            </TableCell>
            <TableCell>
              <StatusBadge status={state} label={STATES[state].label} tone={STATES[state].tone} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
