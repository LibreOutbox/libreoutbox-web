"use client";

import { ErrorState } from "@/components/error-state";
import { Skeleton } from "@/components/ui/skeleton";

import { useTemplate } from "../api/templates";
import { TemplateWorkspace } from "./template-workspace";

export function TemplateWorkspacePage({ id }: { id: string }) {
  const { data: template, error, mutate } = useTemplate(id);

  if (error && !template) {
    return <ErrorState error={error} onRetry={() => void mutate()} />;
  }

  if (!template) {
    return <Skeleton className="h-[640px]" />;
  }

  return (
    <TemplateWorkspace
      key={template.id}
      template={template}
      onChange={(updated) => void mutate(updated, { revalidate: false })}
      onReload={() => mutate()}
    />
  );
}
