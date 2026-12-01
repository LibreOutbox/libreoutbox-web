"use client";

import { Archive, RotateCw, ShieldCheck, TriangleAlert } from "lucide-react";

import { EmailPreviewFrame } from "@/components/email-preview-frame";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isApiError } from "@/lib/api/errors";

import { useMessagePreview } from "../api/messages";
import { PreviewLinksList } from "./preview-links-list";

/** The content of a sent email, rendered again without tracking, with its links listed apart. */
export function MessagePreviewCard({ messageId }: { messageId: string }) {
  const { data: preview, error, isLoading, isValidating, mutate } = useMessagePreview(messageId);

  function body() {
    if (isApiError(error, "MESSAGE_CONTENT_EXPIRED")) {
      return (
        <EmptyState
          icon={Archive}
          title="Content no longer available"
          description="The content of this email was removed after the retention period, or its contact or template was deleted. Its delivery history is still shown."
        />
      );
    }

    if (isApiError(error, "SERVICE_UNAVAILABLE")) {
      return (
        <Alert>
          <TriangleAlert aria-hidden />
          <AlertTitle>The preview cannot be rendered right now</AlertTitle>
          <AlertDescription>
            <p>The template renderer is temporarily unavailable. Try again in a moment.</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              disabled={isValidating}
              onClick={() => void mutate()}
            >
              <RotateCw data-icon="inline-start" aria-hidden />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      );
    }

    if (error && !preview) {
      return (
        <ErrorState
          error={error}
          title="Could not load the preview"
          onRetry={() => void mutate()}
        />
      );
    }

    if (isLoading || !preview) {
      return <Skeleton className="h-96" aria-label="Loading preview" />;
    }

    return (
      <div className="space-y-4">
        <p className="flex items-start gap-2 rounded-md bg-muted/60 p-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Rendered again with tracking disabled: viewing it records no open and links point to
            their original destinations. Links are disabled inside the preview; open them from the
            list below.
          </span>
        </p>
        <p className="text-sm">
          <span className="text-muted-foreground">Subject: </span>
          <span className="font-medium">{preview.subject}</span>
        </p>
        <Tabs defaultValue="html">
          <TabsList>
            <TabsTrigger value="html">HTML</TabsTrigger>
            <TabsTrigger value="text">Text</TabsTrigger>
          </TabsList>
          <TabsContent value="html">
            <EmailPreviewFrame html={preview.html} title={`Preview of ${preview.subject}`} />
          </TabsContent>
          <TabsContent value="text">
            {preview.text ? (
              <pre className="max-h-[560px] overflow-auto rounded-md border bg-muted/40 p-3 text-xs whitespace-pre-wrap">
                {preview.text}
              </pre>
            ) : (
              <p className="text-sm text-muted-foreground">This email has no plain-text part.</p>
            )}
          </TabsContent>
        </Tabs>
        <section aria-labelledby={`links-${messageId}`} className="space-y-2">
          <h3 id={`links-${messageId}`} className="text-sm font-medium">
            Links
          </h3>
          <PreviewLinksList links={preview.links} />
        </section>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Preview</CardTitle>
      </CardHeader>
      <CardContent>{body()}</CardContent>
    </Card>
  );
}
