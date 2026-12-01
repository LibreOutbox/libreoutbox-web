import { Badge } from "@/components/ui/badge";

import { describeScope } from "../lib/scopes";

/** Compact scope badges with the plain-language description as tooltip text. */
export function ScopeList({ scopes }: { scopes: readonly string[] }) {
  return (
    <ul className="flex flex-wrap gap-1" aria-label="Permissions">
      {scopes.map((scope) => (
        <li key={scope}>
          <Badge
            variant="outline"
            className="font-mono text-[11px] font-normal"
            title={describeScope(scope)}
          >
            {scope}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
