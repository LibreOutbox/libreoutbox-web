import { StatusBadge } from "@/components/status-badge";
import { isNullish } from "@/lib/nullish";

import type { Template } from "../api/types";

export function TemplateStatusBadge({
  template,
}: {
  template: Pick<Template, "publishedRevision" | "hasUnpublishedChanges">;
}) {
  if (isNullish(template.publishedRevision)) {
    return <StatusBadge status="DRAFT" label="Draft" />;
  }

  if (template.hasUnpublishedChanges) {
    return (
      <StatusBadge
        status="CHANGED"
        tone="warning"
        label={`v${template.publishedRevision} · unpublished changes`}
      />
    );
  }

  return <StatusBadge status="PUBLISHED" label={`Published v${template.publishedRevision}`} />;
}
