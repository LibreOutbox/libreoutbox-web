"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { buildLoginHref } from "@/lib/auth/return-to";
import type { Me } from "@/lib/auth/session-schema";

import type { InvitationLookup } from "../api/invitation-lookup";
import { InvitationRegisterForm } from "./invitation-register-form";

type InvitationSignedOutProps = {
  token: string;
  invitation: InvitationLookup;
  /** This page, to come back to after signing in. */
  returnTo: string;
  onRegistered: (me: Me) => void;
};

/** For visitors without a session: create an account for the invited email, or sign in. */
export function InvitationSignedOut({
  token,
  invitation,
  returnTo,
  onRegistered,
}: InvitationSignedOutProps) {
  return (
    <Tabs defaultValue="create" className="gap-4">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="create">Create account</TabsTrigger>
        <TabsTrigger value="sign-in">I have an account</TabsTrigger>
      </TabsList>
      <TabsContent value="create">
        <InvitationRegisterForm token={token} email={invitation.email} onSuccess={onRegistered} />
      </TabsContent>
      <TabsContent value="sign-in" className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Sign in as <span className="font-medium text-foreground">{invitation.email}</span>; you
          come back here to join.
        </p>
        <Button asChild className="w-full">
          <Link href={buildLoginHref(returnTo, invitation.email)}>Sign in to accept</Link>
        </Button>
      </TabsContent>
    </Tabs>
  );
}
