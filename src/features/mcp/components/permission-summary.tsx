import { Check } from "lucide-react";

import type { AuthorizationRequest } from "../api/oauth";
import { grantableAreas } from "../lib/consent";

type PermissionSummaryProps = {
  groups: AuthorizationRequest["scopeGroups"];
  /** Scopes the user's role allows in a chosen workspace. */
  grantable: ReadonlySet<string>;
  /** Whether a workspace is chosen; without one there is nothing to summarise yet. */
  hasWorkspace: boolean;
};

/** "All permissions": the areas the app gets everything the user's role allows in. */
export function PermissionSummary({ groups, grantable, hasWorkspace }: PermissionSummaryProps) {
  const areas = grantableAreas(groups, grantable);

  if (areas.length === 0) {
    return (
      <p className="rounded-lg border px-3 py-2.5 text-sm text-muted-foreground">
        {hasWorkspace
          ? "Your role in the selected workspaces allows none of the requested permissions."
          : "Select a workspace to see what the app may do there."}
      </p>
    );
  }

  return (
    <div className="rounded-lg border px-3 py-2.5">
      <p className="text-sm text-muted-foreground">Everything your role allows in:</p>
      <ul aria-label="Areas" className="mt-2 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {areas.map((group) => (
          <li key={group.key} className="flex items-start gap-2 text-sm">
            <span className="flex h-5 items-center">
              <Check className="size-3.5 text-muted-foreground" aria-hidden />
            </span>
            <span className="leading-5">{group.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
