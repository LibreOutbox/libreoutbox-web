import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/lib/auth/permissions";

import type { AuthorizationRequest } from "../api/oauth";

type SingleWorkspaceProps = { workspace: AuthorizationRequest["workspaces"][number] };

/** The user's only workspace: shown as the one the app will use, with nothing to choose. */
export function SingleWorkspace({ workspace }: SingleWorkspaceProps) {
  return (
    <p className="flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm">
      <span className="min-w-0 flex-1 leading-5 font-medium break-words">{workspace.name}</span>
      <Badge variant="secondary" className="font-normal text-muted-foreground">
        <span className="sr-only">, </span>
        {ROLE_LABELS[workspace.role]}
      </Badge>
    </p>
  );
}
