"use client";

import { ErrorState } from "@/components/error-state";
import { Skeleton } from "@/components/ui/skeleton";

import { useAudience } from "../api/audiences";
import { AudienceEditor } from "./audience-editor";

export function AudiencePage({ id }: { id: string }) {
  const { data: audience, error, mutate } = useAudience(id);

  if (error && !audience) {
    return <ErrorState error={error} onRetry={() => void mutate()} />;
  }

  if (!audience) {
    return <Skeleton className="h-96" />;
  }

  return (
    <AudienceEditor
      key={audience.id}
      audience={audience}
      onSaved={(saved) => void mutate(saved, { revalidate: false })}
    />
  );
}
