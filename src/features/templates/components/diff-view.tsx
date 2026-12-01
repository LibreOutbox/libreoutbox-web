import { cn } from "@/lib/utils";

import { hasChanges, lineDiff } from "../lib/revision-diff";

type DiffViewProps = { label: string; before: string; after: string };

/** Line diff of one template part; text markers (+/-) keep it readable without colour. */
export function DiffView({ label, before, after }: DiffViewProps) {
  const lines = lineDiff(before, after);

  if (!hasChanges(lines)) {
    return <p className="text-xs text-muted-foreground">{label}: no changes</p>;
  }

  return (
    <figure className="space-y-1">
      <figcaption className="text-xs font-medium">{label}</figcaption>
      <pre className="max-h-72 overflow-auto rounded-md border bg-muted/30 p-2 text-xs leading-relaxed">
        {lines.map((line, index) => (
          <div
            key={`${String(index)}-${line.kind}`}
            className={cn(
              "whitespace-pre-wrap",
              line.kind === "added" && "bg-success/12 text-success",
              line.kind === "removed" &&
                "bg-destructive/12 text-destructive line-through decoration-transparent",
            )}
          >
            <span aria-hidden className="mr-2 select-none">
              {line.kind === "added" ? "+" : line.kind === "removed" ? "-" : " "}
            </span>
            <span className="sr-only">{line.kind === "same" ? "" : `${line.kind}: `}</span>
            {line.text || " "}
          </div>
        ))}
      </pre>
    </figure>
  );
}
