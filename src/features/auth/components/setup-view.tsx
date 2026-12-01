"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";

import { ErrorState } from "@/components/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { setWorkspaceId } from "@/lib/api/workspace-store";
import type { Me } from "@/lib/auth/session-schema";
import { SESSION_KEY } from "@/lib/auth/use-session";

import { useSetupStatus } from "../api/setup-status";
import { AuthCard } from "./auth-card";
import { SetupForm } from "./setup-form";

/** First-run setup: only available while the server reports `setupRequired`. */
export function SetupView() {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const { data: status, error, mutate: reload } = useSetupStatus();

  useEffect(() => {
    if (status && !status.setupRequired) {
      router.replace("/login");
    }
  }, [router, status]);

  async function handleSuccess(me: Me) {
    const workspace = me.workspaces[0];

    if (workspace) {
      setWorkspaceId(workspace.id);
    }

    await mutate(SESSION_KEY, me, { revalidate: false });
    router.replace("/");
  }

  return (
    <AuthCard
      title="Set up LibreOutbox"
      description="Create the owner account and your first workspace."
    >
      {error ? (
        <ErrorState error={error} onRetry={() => void reload()} />
      ) : status?.setupRequired ? (
        <SetupForm
          onSuccess={(me) => void handleSuccess(me)}
          onAlreadyCompleted={() => {
            toast.info("LibreOutbox is already set up. Sign in with your account.");
            router.replace("/login");
          }}
        />
      ) : (
        <Skeleton className="h-96" />
      )}
    </AuthCard>
  );
}
