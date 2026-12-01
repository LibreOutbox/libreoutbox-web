"use client";

import { LogOut, UserX } from "lucide-react";
import { useState } from "react";

import { FormRootError } from "@/components/form/form-root-error";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import type { Me } from "@/lib/auth/session-schema";

import { acceptInvitation } from "../api/auth-mutations";
import type { InvitationLookup } from "../api/invitation-lookup";

type InvitationSignedInProps = {
  token: string;
  me: Me;
  invitation: InvitationLookup;
  /** Called with the caller's workspaces after joining. */
  onJoined: (workspaces: readonly { id: string; name: string }[]) => Promise<void>;
  onSignOut: () => Promise<void>;
};

function sameEmail(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** For a signed-in user: join the workspace, or sign out when the invitation is for someone else. */
export function InvitationSignedIn({
  token,
  me,
  invitation,
  onJoined,
  onSignOut,
}: InvitationSignedInProps) {
  const [pending, setPending] = useState<"join" | "sign-out" | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [wrongAccount, setWrongAccount] = useState(!sameEmail(me.user.email, invitation.email));
  const role = ROLE_LABELS[invitation.role];

  async function join() {
    setPending("join");
    setFailure(null);

    try {
      await onJoined(await acceptInvitation(token));
    } catch (cause) {
      setPending(null);

      if (isApiError(cause, "FORBIDDEN")) {
        setWrongAccount(true);
      } else if (isApiError(cause, "NOT_FOUND")) {
        setFailure("This invitation is invalid, expired or has already been used.");
      } else {
        setFailure(getErrorMessage(cause));
      }
    }
  }

  async function signOut() {
    setPending("sign-out");
    await onSignOut();
    setPending(null);
  }

  if (wrongAccount) {
    return (
      <div className="flex flex-col gap-3">
        <Alert>
          <UserX aria-hidden />
          <AlertTitle>This invitation is for a different email</AlertTitle>
          <AlertDescription>
            It was sent to {invitation.email}, but you are signed in as {me.user.email}. Sign out,
            then sign in or create an account with the invited address.
          </AlertDescription>
        </Alert>
        <Button className="w-full" disabled={pending !== null} onClick={() => void signOut()}>
          {pending === "sign-out" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <LogOut data-icon="inline-start" aria-hidden />
          )}
          Sign out and continue
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Signed in as <span className="font-medium text-foreground">{me.user.email}</span>.
      </p>
      <FormRootError message={failure ?? undefined} />
      <Button className="w-full" disabled={pending !== null} onClick={() => void join()}>
        {pending === "join" ? <Spinner data-icon="inline-start" /> : null}
        Join {invitation.workspaceName} as {role}
      </Button>
    </div>
  );
}
