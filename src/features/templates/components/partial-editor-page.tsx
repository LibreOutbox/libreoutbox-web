"use client";

import { ErrorState } from "@/components/error-state";
import { Skeleton } from "@/components/ui/skeleton";

import { usePartial } from "../api/partials";
import { PartialEditor } from "./partial-editor";

export function PartialEditorPage({ id }: { id: string }) {
  const { data: partial, error, mutate } = usePartial(id);

  if (error && !partial) {
    return <ErrorState error={error} onRetry={() => void mutate()} />;
  }

  if (!partial) {
    return <Skeleton className="h-[640px]" />;
  }

  return (
    <PartialEditor
      key={`${partial.id}-${String(partial.revision)}`}
      partial={partial}
      onChange={(updated) => void mutate(updated, { revalidate: true })}
    />
  );
}
