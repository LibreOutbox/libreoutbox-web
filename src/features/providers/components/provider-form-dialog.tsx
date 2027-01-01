"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { ErrorState } from "@/components/error-state";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useRevalidate } from "@/lib/api/swr";

import {
  PROVIDERS_PATH,
  createProvider,
  updateProvider,
  useProviderTypes,
  type Provider,
  type ProviderType,
} from "../api/providers";
import { toCreateInput, toUpdateInput } from "../lib/provider-settings";
import { ProviderForm } from "./provider-form";
import { FeedbackUrlPanel } from "./feedback-url-panel";
import { ProviderTypePicker } from "./provider-type-picker";

type ProviderFormDialogProps = {
  trigger: ReactNode;
  provider?: Provider;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Create (choose a provider type, then fill its settings) or edit a provider. A new provider's
 * webhook URL is shown once and lives only in this dialog's state, so render the dialog where the
 * updated provider list does not unmount it.
 */
export function ProviderFormDialog({
  trigger,
  provider,
  open,
  onOpenChange,
}: ProviderFormDialogProps) {
  const revalidate = useRevalidate();
  const [chosen, setChosen] = useState<string | null>(provider?.type ?? null);
  const [created, setCreated] = useState<{ type: string; url: string } | null>(null);
  const { data: providerTypes, error, mutate } = useProviderTypes();
  const providerType = providerTypes?.find((candidate) => candidate.type === chosen);

  function close() {
    onOpenChange(false);
    setCreated(null);
    setChosen(provider?.type ?? null);
  }

  async function save(selected: ProviderType, values: Parameters<typeof toCreateInput>[1]) {
    if (provider) {
      await updateProvider(provider.id, toUpdateInput(selected, provider, values));
      await revalidate(PROVIDERS_PATH);
      toast.success("Provider saved");
      close();

      return;
    }

    const result = await createProvider(toCreateInput(selected, values));
    await revalidate(PROVIDERS_PATH);
    toast.success("Provider created");

    if (result.feedback.url) {
      setCreated({ type: result.type, url: result.feedback.url });
    } else {
      close();
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          onOpenChange(true);
        } else {
          close();
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {created
              ? "Connect delivery feedback"
              : provider
                ? `Edit “${provider.name}”`
                : "New provider"}
          </DialogTitle>
          <DialogDescription>
            {created
              ? "Add this webhook at the provider to receive delivery feedback."
              : provider
                ? "Changes apply to the next send."
                : providerType
                  ? `Connect ${providerType.displayName}. You can test it before you send.`
                  : "Choose your email provider."}
          </DialogDescription>
        </DialogHeader>
        {created ? (
          <>
            <FeedbackUrlPanel type={created.type} url={created.url} />
            <DialogFooter>
              <Button onClick={close}>Done</Button>
            </DialogFooter>
          </>
        ) : error && !providerTypes ? (
          <ErrorState error={error} onRetry={() => void mutate()} />
        ) : !providerTypes ? (
          <Skeleton className="h-48" />
        ) : providerType ? (
          <ProviderForm
            key={providerType.type}
            providerType={providerType}
            provider={provider}
            onSubmit={(values) => save(providerType, values)}
            onCancel={
              provider
                ? close
                : () => {
                    setChosen(null);
                  }
            }
          />
        ) : (
          <ProviderTypePicker providerTypes={providerTypes} onChoose={setChosen} />
        )}
      </DialogContent>
    </Dialog>
  );
}
