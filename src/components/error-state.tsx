import { AlertTriangle, RotateCw, SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ApiError, getErrorDescription, getErrorMessage } from "@/lib/api/errors";

type ErrorStateProps = {
  error: unknown;
  title?: string;
  onRetry?: () => void;
};

/** A missing resource (or a malformed id in the URL): retrying cannot help. */
function isNotFound(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 404 ||
      (error.status === 400 && error.fieldErrors.some((field) => field.field === "id")))
  );
}

/** Error placeholder for failed loads, with an optional retry; missing resources get no retry. */
export function ErrorState({
  error,
  title = "Could not load this data",
  onRetry,
}: ErrorStateProps) {
  if (isNotFound(error)) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center"
      >
        <SearchX className="size-6 text-muted-foreground" aria-hidden />
        <div className="space-y-1">
          <p className="font-medium">Not found</p>
          <p className="text-sm text-muted-foreground">
            It may have been deleted, or the link is wrong.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center"
    >
      <AlertTriangle className="size-6 text-destructive" aria-hidden />
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{getErrorMessage(error)}</p>
        {getErrorDescription(error) ? (
          <p className="font-mono text-xs text-muted-foreground">{getErrorDescription(error)}</p>
        ) : null}
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw data-icon="inline-start" />
          Try again
        </Button>
      ) : null}
    </div>
  );
}
