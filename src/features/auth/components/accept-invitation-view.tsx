"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useSWRConfig } from "swr";

import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/errors";
import { setWorkspaceId } from "@/lib/api/workspace-store";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import type { Me } from "@/lib/auth/session-schema";
import { SESSION_KEY } from "@/lib/auth/use-session";
import { formatRelative } from "@/lib/format";

import { logout } from "../api/auth-mutations";
import { isLookupKey, useInvitationLookup } from "../api/invitation-lookup";
import { useOptionalSession } from "../api/use-optional-session";
import { AuthCard } from "./auth-card";
import { InvitationSignedIn } from "./invitation-signed-in";
import { InvitationSignedOut } from "./invitation-signed-out";

/** The workspace that was joined: new in the list, or else the one with the invitation's name. */
function joinedWorkspaceId(
  before: readonly { id: string }[],
  after: readonly { id: string; name: string }[],
  workspaceName: string,
): string | null {
  const known = new Set(before.map((workspace) => workspace.id));

  return (
    after.find((workspace) => !known.has(workspace.id))?.id ??
    after.find((workspace) => workspace.name === workspaceName)?.id ??
    null
  );
}

/**
 * The invitation link's page (`/invitations/accept?token=…`): shows which workspace and role the
 * invitation is for, then lets a signed-in user join, or a visitor create an account or sign in.
 */
export function AcceptInvitationView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const { mutate } = useSWRConfig();
  const session = useOptionalSession();
  const lookup = useInvitationLookup(token || null);
  const returnTo = `/invitations/accept?${new URLSearchParams({ token }).toString()}`;

  function enter(workspaceId: string | null, message: string) {
    if (workspaceId) {
      setWorkspaceId(workspaceId);
    }

    toast.success(message);
    router.replace("/");
  }

  async function joined(me: Me, workspaces: readonly { id: string; name: string }[]) {
    const workspaceName = lookup.data?.workspaceName ?? "";
    await mutate(SESSION_KEY);
    enter(
      joinedWorkspaceId(me.workspaces, workspaces, workspaceName),
      `You joined ${workspaceName}`,
    );
  }

  async function registered(created: Me) {
    await mutate(SESSION_KEY, created, { revalidate: false });
    enter(created.workspaces[0]?.id ?? null, "Welcome! Your account is ready.");
  }

  async function signOut() {
    try {
      await logout();
    } catch {
      toast.error("Could not sign out cleanly. Try again.");

      return;
    }

    // Forget every cached response of the previous account (but not this invitation), then show
    // the signed-out choices.
    await mutate((key) => !isLookupKey(key), undefined, { revalidate: false });
    await session.mutate(null, { revalidate: false });
  }

  if (!token) {
    return (
      <AuthCard
        title="Invitation link incomplete"
        description="The link is missing its token. Open the full link from the invitation."
      >
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  if (isApiError(lookup.error, "NOT_FOUND")) {
    return (
      <AuthCard
        title="This invitation is no longer valid"
        description="It may have expired, been revoked or already been used. Ask a workspace owner or admin to invite you again."
      >
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  const error = lookup.error ?? session.error;

  if (error) {
    return (
      <AuthCard title="Accept invitation">
        <ErrorState
          error={error}
          onRetry={() => {
            void lookup.mutate();
            void session.mutate();
          }}
        />
      </AuthCard>
    );
  }

  if (!lookup.data || session.data === undefined) {
    return (
      <AuthCard title="Accept invitation">
        <Skeleton className="h-32" />
      </AuthCard>
    );
  }

  const invitation = lookup.data;
  const me = session.data;

  return (
    <AuthCard
      title={`Join ${invitation.workspaceName}`}
      description={
        <>
          You are invited as{" "}
          <span className="font-medium text-foreground">{ROLE_LABELS[invitation.role]}</span>. The
          invitation expires {formatRelative(invitation.expiresAt)}.
        </>
      }
    >
      {me ? (
        <InvitationSignedIn
          token={token}
          me={me}
          invitation={invitation}
          onJoined={(workspaces) => joined(me, workspaces)}
          onSignOut={signOut}
        />
      ) : (
        <InvitationSignedOut
          token={token}
          invitation={invitation}
          returnTo={returnTo}
          onRegistered={(created) => void registered(created)}
        />
      )}
    </AuthCard>
  );
}
