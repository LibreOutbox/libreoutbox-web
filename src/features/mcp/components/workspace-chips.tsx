import { Badge } from "@/components/ui/badge";

/** The workspaces a connection may use, as compact chips. */
export function WorkspaceChips({
  workspaces,
}: {
  workspaces: readonly { id: string; name: string }[];
}) {
  return (
    <ul className="flex flex-wrap gap-1" aria-label="Workspaces">
      {workspaces.map((workspace) => (
        <li key={workspace.id}>
          <Badge variant="secondary" className="font-normal">
            {workspace.name}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
