"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSWRConfig } from "swr";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveReturnTo } from "@/lib/auth/return-to";
import type { Me } from "@/lib/auth/session-schema";
import { SESSION_KEY } from "@/lib/auth/use-session";

import { useSetupStatus } from "../api/setup-status";
import { AuthCard } from "./auth-card";
import { SignupForm } from "./signup-form";

export function SignupView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { mutate } = useSWRConfig();
  const { data: status } = useSetupStatus();

  async function handleSuccess(me: Me) {
    await mutate(SESSION_KEY, me, { revalidate: false });
    router.replace(resolveReturnTo(searchParams.get("returnTo")));
  }

  const loginLink = (
    <span>
      Already have an account?{" "}
      <Link
        href="/login"
        className="font-medium text-foreground underline-offset-4 hover:underline"
      >
        Sign in
      </Link>
    </span>
  );

  if (!status) {
    return (
      <AuthCard title="Create an account">
        <Skeleton className="h-80" />
      </AuthCard>
    );
  }

  if (!status.signupEnabled) {
    return (
      <AuthCard
        title="Sign-up is disabled"
        description="Ask a workspace admin to invite you by email."
        footer={loginLink}
      >
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Create an account" footer={loginLink}>
      <SignupForm onSuccess={(me) => void handleSuccess(me)} />
    </AuthCard>
  );
}
