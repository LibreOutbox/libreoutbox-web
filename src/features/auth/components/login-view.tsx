"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useSWRConfig } from "swr";

import { Skeleton } from "@/components/ui/skeleton";
import { getWorkspaceId, setWorkspaceId } from "@/lib/api/workspace-store";
import { resolveCurrentWorkspace } from "@/lib/auth/current-workspace";
import { resolveReturnTo } from "@/lib/auth/return-to";
import type { Me } from "@/lib/auth/session-schema";
import { SESSION_KEY } from "@/lib/auth/use-session";

import { useSetupStatus } from "../api/setup-status";
import { AuthCard } from "./auth-card";
import { LoginForm } from "./login-form";

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { mutate } = useSWRConfig();
  const { data: status } = useSetupStatus();
  const returnTo = resolveReturnTo(searchParams.get("returnTo"));
  const prefilledEmail = searchParams.get("email")?.trim().slice(0, 320) ?? "";

  useEffect(() => {
    if (status?.setupRequired) {
      router.replace("/setup");
    }
  }, [router, status?.setupRequired]);

  async function handleSuccess(me: Me) {
    // Keep the workspace the user worked in (a returnTo link usually points into it) while they are
    // still a member; otherwise start in the first one.
    const workspace = resolveCurrentWorkspace(me.workspaces, getWorkspaceId());

    if (workspace) {
      setWorkspaceId(workspace.id);
    }

    await mutate(SESSION_KEY, me, { revalidate: false });
    router.replace(returnTo);
  }

  return (
    <AuthCard
      title="Sign in"
      description="Welcome back to your outbox."
      footer={
        status?.signupEnabled ? (
          <span>
            No account?{" "}
            <Link
              href="/signup"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Create one
            </Link>
          </span>
        ) : undefined
      }
    >
      {status?.setupRequired ? (
        <Skeleton className="h-48" />
      ) : (
        <LoginForm defaultEmail={prefilledEmail} onSuccess={(me) => void handleSuccess(me)} />
      )}
    </AuthCard>
  );
}
