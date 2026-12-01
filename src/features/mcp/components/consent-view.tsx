"use client";

import { ExternalLink } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { ErrorState } from "@/components/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/errors";
import { useWorkspaceId } from "@/lib/api/use-workspace-id";
import { buildLoginHref } from "@/lib/auth/return-to";
import { useOptionalSession } from "@/features/auth/api/use-optional-session";

import { useAuthorizationRequest } from "../api/oauth";
import { homePageHost } from "../lib/consent";
import { CONSENT_ERRORS } from "../lib/redirect";
import { ConsentForm } from "./consent-form";
import { ConsentLogos } from "./consent-logos";
import { ConsentShell } from "./consent-shell";

function requestErrorText(error: unknown): string | null {
  if (isApiError(error, "NOT_FOUND")) {
    return "This connection request does not exist. Start the connection again from the app.";
  }

  if (isApiError(error, "CONFLICT")) {
    return "This connection request was already answered or has expired. Start the connection again from the app.";
  }

  if (isApiError(error, "PRECONDITION_FAILED")) {
    return "The app could not be verified (its client metadata document is unavailable or does not list the return address).";
  }

  if (isApiError(error, "RATE_LIMITED")) {
    return "Too many connection attempts. Wait a few minutes and try again.";
  }

  return null;
}

type ConsentViewProps = { navigate?: (url: string) => void };

/**
 * OAuth consent page (`/oauth/consent?request=<handle>`), linked from the backend's authorization
 * endpoint. Signs the user in first, then shows the request.
 */
export function ConsentView({
  navigate = (url) => {
    window.location.assign(url);
  },
}: ConsentViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const handle = searchParams.get("request");
  const errorCode = searchParams.get("error");
  const session = useOptionalSession();
  const currentWorkspaceId = useWorkspaceId();
  const signedIn = Boolean(session.data);
  const request = useAuthorizationRequest(signedIn && handle && !errorCode ? handle : null);

  useEffect(() => {
    if (session.data === null && handle && !errorCode) {
      router.replace(
        buildLoginHref(`/oauth/consent?${new URLSearchParams({ request: handle }).toString()}`),
      );
    }
  }, [session.data, handle, errorCode, router]);

  if (errorCode || !handle) {
    const known = errorCode ? CONSENT_ERRORS[errorCode] : undefined;

    return (
      <ConsentShell title={known?.title ?? "Connection request not found"}>
        <p className="text-sm text-muted-foreground">
          {known?.description ??
            "This page is opened by apps such as Claude or ChatGPT when you connect them to LibreOutbox. Start the connection from the app."}
        </p>
      </ConsentShell>
    );
  }

  if (session.error) {
    return (
      <ConsentShell title="Connect an app">
        <ErrorState error={session.error} onRetry={() => void session.mutate()} />
      </ConsentShell>
    );
  }

  if (request.error) {
    const text = requestErrorText(request.error);

    return (
      <ConsentShell title="This request cannot be completed">
        {text ? (
          <p className="text-sm text-muted-foreground">{text}</p>
        ) : (
          <ErrorState error={request.error} onRetry={() => void request.mutate()} />
        )}
      </ConsentShell>
    );
  }

  if (!request.data) {
    return (
      <ConsentShell title="Connect an app">
        <Skeleton className="h-64" />
      </ConsentShell>
    );
  }

  const { client } = request.data;
  const name = client.name || "An app";
  const host = homePageHost(client.clientUri);

  return (
    <ConsentShell
      media={<ConsentLogos clientId={client.clientId} logoUri={client.logoUri} />}
      title={
        request.data.existingConnection
          ? `${name} wants to update its access to your LibreOutbox account`
          : `${name} wants to access your LibreOutbox account`
      }
      description={
        host && client.clientUri ? (
          <a
            href={client.clientUri}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 underline-offset-4 hover:text-foreground hover:underline"
          >
            {host}
            <ExternalLink className="size-3" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : null
      }
    >
      <ConsentForm
        key={handle}
        handle={handle}
        request={request.data}
        currentWorkspaceId={currentWorkspaceId}
        navigate={navigate}
      />
    </ConsentShell>
  );
}
