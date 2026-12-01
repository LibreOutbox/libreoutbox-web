"use client";

import { Webhook } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { InfoTip } from "@/components/info-tip";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";

import { PROVIDERS_PATH, rotateFeedbackUrl, type Provider } from "../api/providers";
import { FeedbackUrlPanel } from "./feedback-url-panel";

/** Issues a new feedback webhook URL; the previous one stops working. The URL lives only in dialog state. */
export function FeedbackUrlDialog({ provider }: { provider: Provider }) {
  const revalidate = useRevalidate();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const configured = provider.feedback.configured;

  async function issue() {
    setPending(true);

    try {
      const result = await rotateFeedbackUrl(provider.id);
      setUrl(result.url);
      await revalidate(PROVIDERS_PATH);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);

        if (!next) {
          setUrl(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Webhook data-icon="inline-start" aria-hidden />
          {configured ? "Webhook URL" : "Set up webhook"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-1">
            Delivery feedback for “{provider.name}”{" "}
            <InfoTip term="feedbackWebhook" label="About feedback webhooks" />
          </DialogTitle>
          <DialogDescription>
            Bounces and complaints reported here suppress the address.
          </DialogDescription>
        </DialogHeader>
        {url ? (
          <FeedbackUrlPanel type={provider.type} url={url} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {configured
              ? "A URL is configured and cannot be shown again. A new URL replaces it immediately."
              : "Issue a webhook URL and paste it into the provider's webhook settings."}
          </p>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setOpen(false);
            }}
          >
            {url ? "Done" : "Cancel"}
          </Button>
          {url ? null : (
            <Button
              type="button"
              onClick={() => void issue()}
              disabled={pending}
              variant={configured ? "destructive" : "default"}
            >
              {pending ? <Spinner data-icon="inline-start" /> : null}
              {configured ? "Issue a new URL" : "Issue URL"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
