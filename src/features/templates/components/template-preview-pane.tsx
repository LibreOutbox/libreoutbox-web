"use client";

import { CloudOff, Monitor, Moon, RefreshCw, Smartphone } from "lucide-react";
import { useState, type ReactNode } from "react";

import { EmailPreviewFrame } from "@/components/email-preview-frame";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getErrorMessage } from "@/lib/api/errors";

import { lastGoodPreview, type PreviewState } from "../hooks/use-live-preview";
import { TemplateProblemsList } from "./template-problems-list";

const MOBILE_WIDTH = 375;

type TemplatePreviewPaneProps = {
  state: PreviewState;
  onRefresh: () => void;
  /** Why the preview may be behind the editor (unsaved or invalid edits), shown as a hint. */
  staleReason?: string | null;
  partialIds: ReadonlyMap<string, string>;
  /** Replaces the frame while there is nothing to render (for example no template chosen). */
  placeholder?: ReactNode;
  /** Extra controls on the left of the toolbar. */
  controls?: ReactNode;
};

/**
 * The server-rendered preview: HTML in a sandboxed iframe or the plain-text part, at desktop or
 * phone width, optionally on a dark background. The last good render stays while a newer one
 * loads or fails; render problems are listed above it.
 */
export function TemplatePreviewPane({
  state,
  onRefresh,
  staleReason,
  partialIds,
  placeholder,
  controls,
}: TemplatePreviewPaneProps) {
  const [part, setPart] = useState<"html" | "text">("html");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [dark, setDark] = useState(false);
  const preview = lastGoodPreview(state);
  const loading = state.kind === "loading";

  return (
    <section aria-label="Preview" className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1">
        {controls}
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={part}
          onValueChange={(value) => {
            if (value === "html" || value === "text") {
              setPart(value);
            }
          }}
          aria-label="Part to preview"
        >
          <ToggleGroupItem value="html">HTML</ToggleGroupItem>
          <ToggleGroupItem value="text">Text</ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={device}
          onValueChange={(value) => {
            if (value === "desktop" || value === "mobile") {
              setDevice(value);
            }
          }}
          aria-label="Preview width"
          disabled={part === "text"}
        >
          <ToggleGroupItem value="desktop" aria-label="Desktop width">
            <Monitor aria-hidden />
          </ToggleGroupItem>
          <ToggleGroupItem value="mobile" aria-label="Mobile width">
            <Smartphone aria-hidden />
          </ToggleGroupItem>
        </ToggleGroup>
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              variant="outline"
              size="sm"
              pressed={dark}
              onPressedChange={setDark}
              aria-label="Dark background"
              disabled={part === "text"}
            >
              <Moon aria-hidden />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Check the email on a dark background (dark mode clients)</TooltipContent>
        </Tooltip>
        <div className="ml-auto flex items-center gap-1">
          {loading ? (
            <span role="status" className="flex items-center gap-1 text-xs text-muted-foreground">
              <Spinner aria-hidden /> Rendering…
            </span>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onRefresh}
            aria-label="Refresh preview"
          >
            <RefreshCw aria-hidden />
          </Button>
        </div>
      </div>
      {state.kind === "failed" ? (
        <TemplateProblemsList
          title="The preview could not be rendered"
          problems={state.problems}
          partialIds={partialIds}
        />
      ) : null}
      {state.kind === "unavailable" ? (
        <Alert>
          <CloudOff aria-hidden />
          <AlertTitle>The template renderer is unavailable</AlertTitle>
          <AlertDescription>
            Previews, saving and publishing resume when it is back. Queued emails wait.
          </AlertDescription>
        </Alert>
      ) : null}
      {state.kind === "error" ? (
        <p role="alert" className="text-sm text-destructive">
          {getErrorMessage(state.error)}
        </p>
      ) : null}
      {placeholder ? (
        placeholder
      ) : preview ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <p className="truncate text-sm">
            <span className="text-muted-foreground">Subject: </span>
            <span className="font-medium">{preview.subject}</span>
          </p>
          {part === "html" ? (
            <EmailPreviewFrame
              html={preview.html}
              title="Rendered email preview"
              width={device === "mobile" ? MOBILE_WIDTH : undefined}
              dark={dark}
              containerClassName="min-h-0 flex-1"
              className="h-[70svh] lg:h-full lg:min-h-[400px]"
            />
          ) : (
            <pre className="min-h-[320px] flex-1 overflow-auto rounded-md border bg-muted/30 p-3 text-xs whitespace-pre-wrap">
              {preview.text ?? "No plain-text part."}
            </pre>
          )}
        </div>
      ) : (
        <Skeleton className="min-h-[420px] flex-1" />
      )}
      {staleReason ? <p className="text-xs text-muted-foreground">{staleReason}</p> : null}
    </section>
  );
}
