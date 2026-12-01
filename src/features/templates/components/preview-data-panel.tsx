"use client";

import { Wand2 } from "lucide-react";
import { useId } from "react";

import { CodeEditor } from "@/components/code-editor";
import { InfoTip } from "@/components/info-tip";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/error-state";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { cn } from "@/lib/utils";

import type { usePreviewContextState } from "../hooks/use-preview-context";
import { describeDataSize, formatPreviewData } from "../lib/preview-data";
import { ContactPicker } from "./contact-picker";
import { ContextSaveStatus } from "./context-save-status";

type PreviewDataPanelProps = {
  context: ReturnType<typeof usePreviewContextState>;
  canWrite: boolean;
  /** Height of the JSON editor, for example "100%" in a full-height side panel. */
  editorHeight?: string;
};

/**
 * The contact and the sample data previews and test sends render with. Both are stored for the
 * template (shared by the workspace) and restored when it is opened again.
 */
export function PreviewDataPanel({
  context,
  canWrite,
  editorHeight = "360px",
}: PreviewDataPanelProps) {
  const contactLabel = useId();
  const dataHint = useId();
  const { parsed } = context;
  const { can } = usePermissions();

  if (context.error) {
    return <ErrorState error={context.error} onRetry={() => void context.reload()} />;
  }

  if (context.loading) {
    return <Skeleton className="h-80" />;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1 text-sm font-semibold">
          Preview data
          <InfoTip label="About preview data">
            Previews and test sends render with this contact and data. Real emails use the
            recipient&apos;s contact and the data sent with the API call, sequence event or
            campaign. Saved for this template and shared with your workspace.
          </InfoTip>
        </h2>
        <ContextSaveStatus state={context.saveState} onRetry={context.retry} />
      </div>
      <div className="space-y-1.5">
        <Label id={contactLabel}>Contact</Label>
        <ContactPicker
          value={context.contactId}
          onChange={context.setContactId}
          labelledBy={contactLabel}
          disabled={!canWrite || !can("contacts:read")}
        />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label>
            Data <code className="text-xs font-normal text-muted-foreground">{"{{data.*}}"}</code>
          </Label>
          {parsed.ok && canWrite ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                context.setDataText(formatPreviewData(parsed.value));
              }}
            >
              <Wand2 data-icon="inline-start" aria-hidden />
              Format
            </Button>
          ) : null}
        </div>
        <div className="min-h-[240px] flex-1">
          <CodeEditor
            language="json"
            label="Preview data JSON"
            value={context.dataText}
            onChange={context.setDataText}
            height={editorHeight}
            readOnly={!canWrite}
            invalid={!parsed.ok}
            describedBy={dataHint}
          />
        </div>
        <p
          id={dataHint}
          className={cn("text-xs", parsed.ok ? "text-muted-foreground" : "text-destructive")}
          aria-live="polite"
        >
          {parsed.ok
            ? describeDataSize(parsed.chars)
            : `${parsed.error}${parsed.chars === null ? "" : ` (${describeDataSize(parsed.chars)})`} The preview keeps the last valid data.`}
        </p>
      </div>
    </div>
  );
}
