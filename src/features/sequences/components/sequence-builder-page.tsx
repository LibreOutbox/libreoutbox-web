"use client";

import { ErrorState } from "@/components/error-state";
import { Skeleton } from "@/components/ui/skeleton";

import { useSequence } from "../api/sequences";
import { SequenceBuilder } from "./sequence-builder";

export function SequenceBuilderPage({ id }: { id: string }) {
  const { data: sequence, error, mutate } = useSequence(id);

  if (error && !sequence) {
    return <ErrorState error={error} onRetry={() => void mutate()} />;
  }

  if (!sequence) {
    return <Skeleton className="h-[600px]" />;
  }

  return (
    <SequenceBuilder
      key={sequence.id}
      sequence={sequence}
      onSequenceChange={(updated) => void mutate(updated, { revalidate: false })}
    />
  );
}
