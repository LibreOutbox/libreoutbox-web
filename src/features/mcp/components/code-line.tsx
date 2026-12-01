import { CopyButton } from "@/components/copy-button";

/** A single line of code with a copy button. */
export function CodeLine({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-2">
      <code className="min-w-0 flex-1 overflow-x-auto text-xs whitespace-nowrap">{value}</code>
      <CopyButton value={value} label={label} variant="ghost" size="icon-sm" />
    </div>
  );
}
