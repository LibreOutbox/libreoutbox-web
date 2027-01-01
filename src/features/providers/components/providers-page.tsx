"use client";

import { Mailbox, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { InfoTip } from "@/components/info-tip";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { useSession } from "@/lib/auth/use-session";

import {
  PROVIDERS_PATH,
  deleteProvider,
  makeDefaultProvider,
  updateProvider,
  useProviders,
  useProviderTypes,
  type Provider,
} from "../api/providers";
import { ProviderCard } from "./provider-card";
import { ProviderFormDialog } from "./provider-form-dialog";

const MESSAGES = {
  default: (name: string) => `${name} is now the default`,
  disable: (name: string) => `${name} disabled`,
  enable: (name: string) => `${name} enabled`,
  delete: () => "Provider deleted",
};

function perform(provider: Provider, action: keyof typeof MESSAGES) {
  switch (action) {
    case "default":
      return makeDefaultProvider(provider.id);
    case "disable":
      return updateProvider(provider.id, { status: "DISABLED" });
    case "enable":
      return updateProvider(provider.id, { status: "ACTIVE" });
    case "delete":
      return deleteProvider(provider.id);
  }
}

export function ProvidersPage() {
  const { data, error, isLoading, mutate } = useProviders();
  const { data: providerTypes } = useProviderTypes();
  const { data: me } = useSession();
  const { can } = usePermissions();
  const revalidate = useRevalidate();
  const manage = can("providers:manage");
  const [creating, setCreating] = useState(false);

  async function run(provider: Provider, action: keyof typeof MESSAGES) {
    try {
      await perform(provider, action);
      await revalidate(PROVIDERS_PATH);
      toast.success(MESSAGES[action](provider.name));
    } catch (cause) {
      toast.error(getErrorMessage(cause));
      throw cause;
    }
  }

  const newLabel = (
    <>
      <Plus data-icon="inline-start" aria-hidden />
      New provider
    </>
  );

  return (
    <>
      <PageHeader
        title="Providers"
        info={<InfoTip term="provider" label="About providers" />}
        description="The email providers this workspace sends through."
        actions={
          manage ? (
            <ProviderFormDialog
              open={creating}
              onOpenChange={setCreating}
              trigger={<Button>{newLabel}</Button>}
            />
          ) : null
        }
      />
      {error && !data ? (
        <ErrorState error={error} onRetry={() => void mutate()} />
      ) : isLoading && !data ? (
        <Skeleton className="h-40" />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Mailbox}
          title="No providers yet"
          description="Connect an email provider to start sending."
          action={
            // Opens the header's dialog: this button disappears with the first provider.
            manage ? (
              <Button
                onClick={() => {
                  setCreating(true);
                }}
              >
                {newLabel}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {data.items.map((provider) => (
            <ProviderCard
              key={provider.id}
              provider={provider}
              providerType={providerTypes?.find(
                (providerType) => providerType.type === provider.type,
              )}
              manage={manage}
              defaultTestRecipient={me?.user.email ?? ""}
              onAction={(action) => run(provider, action)}
            />
          ))}
        </div>
      )}
    </>
  );
}
