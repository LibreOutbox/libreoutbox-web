import { AlertTriangle } from "lucide-react";

import { CopyButton } from "@/components/copy-button";
import { DocsLink } from "@/components/docs-link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import { feedbackInstructions, providerMetadata } from "./provider-metadata";

/** Shows a freshly issued webhook URL once, with the provider's setup steps. */
export function FeedbackUrlPanel({ type, url }: { type: string; url: string }) {
  const instructions = feedbackInstructions(type);
  const verified = providerMetadata(type).verifiesFeedback === true;

  return (
    <div className="space-y-3">
      <Alert>
        <AlertTriangle aria-hidden />
        <AlertTitle>Copy this URL now</AlertTitle>
        <AlertDescription>
          {verified
            ? "It is shown only once. Keep it private and issue a new one if it leaks."
            : "It is shown only once. Anyone with it can post delivery events for this provider. Issue a new one if it leaks."}
        </AlertDescription>
      </Alert>
      <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-2">
        <code className="min-w-0 flex-1 text-xs break-all" data-testid="feedback-url">
          {url}
        </code>
        <CopyButton value={url} label="Copy URL" />
      </div>
      <div className="space-y-1 text-sm">
        <p className="font-medium">{instructions.title}</p>
        <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
          {instructions.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        {instructions.note ? (
          <p className="text-xs text-muted-foreground">{instructions.note}</p>
        ) : null}
        {instructions.docsPage ? (
          <DocsLink page={instructions.docsPage} className="text-xs underline underline-offset-4">
            Full setup guide in the documentation
          </DocsLink>
        ) : null}
      </div>
    </div>
  );
}
