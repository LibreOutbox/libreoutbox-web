"use client";

import { Gauge, MousePointerClick, Pause, Pencil, Play, Star, Trash2 } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { InfoTip } from "@/components/info-tip";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRelative } from "@/lib/format";
import { isNullish } from "@/lib/nullish";

import type { Provider, ProviderType } from "../api/providers";
import { ProviderFormDialog } from "./provider-form-dialog";
import { FeedbackUrlDialog } from "./feedback-url-dialog";
import { ProviderLogo } from "./provider-logo";
import { TestProviderDialog } from "./test-provider-dialog";

type ProviderCardProps = {
  provider: Provider;
  providerType: ProviderType | undefined;
  manage: boolean;
  defaultTestRecipient: string;
  onAction: (action: "default" | "disable" | "enable" | "delete") => Promise<unknown>;
};

function TestStatus({ provider }: { provider: Provider }) {
  if (isNullish(provider.lastTestSucceeded)) {
    return <StatusBadge status="UNTESTED" tone="neutral" label="Not tested" />;
  }

  return provider.lastTestSucceeded ? (
    <StatusBadge
      status="OK"
      tone="success"
      label={`Test passed ${formatRelative(provider.lastTestedAt)}`}
    />
  ) : (
    <StatusBadge status="FAILED" label={`Test failed ${formatRelative(provider.lastTestedAt)}`} />
  );
}

export function ProviderCard({
  provider,
  providerType,
  manage,
  defaultTestRecipient,
  onAction,
}: ProviderCardProps) {
  const [editing, setEditing] = useState(false);
  const disabled = provider.status === "DISABLED";

  return (
    <Card className={disabled ? "opacity-75" : undefined}>
      <CardHeader className="flex items-start gap-3">
        <ProviderLogo type={provider.type} className="size-10" />
        <div className="grid min-w-0 flex-1 gap-1.5">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            {provider.name}
            {provider.default ? (
              <Badge>
                Default{" "}
                <InfoTip
                  term="defaultProvider"
                  label="About the default provider"
                  className="text-primary-foreground"
                />
              </Badge>
            ) : null}
          </CardTitle>
          <CardDescription className="break-words">
            <span className="font-medium text-foreground">
              {providerType?.displayName ?? provider.type}
            </span>
            {" · "}
            {provider.fromName ? `${provider.fromName} ` : ""}&lt;{provider.fromEmail}&gt;
            {provider.smtp
              ? ` · ${provider.smtp.host}:${String(provider.smtp.port)} (${provider.smtp.security})`
              : ""}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {disabled ? <StatusBadge status="DISABLED" tone="neutral" label="Disabled" /> : null}
          <TestStatus provider={provider} />
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Gauge className="size-3.5" aria-hidden />
            {provider.maxSendsPerSecond
              ? `${String(provider.maxSendsPerSecond)}/s`
              : "Default rate"}
          </span>
          {provider.trackingSource === "PROVIDER" ? (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <MousePointerClick className="size-3.5" aria-hidden />
              Provider tracks opens and clicks
            </span>
          ) : null}
          {provider.feedback.supported ? (
            <StatusBadge
              status={provider.feedback.configured ? "ACTIVE" : "PENDING"}
              tone={provider.feedback.configured ? "success" : "warning"}
              label={provider.feedback.configured ? "Webhook URL issued" : "Webhook not set up"}
            />
          ) : null}
        </div>
        {manage ? (
          <div className="flex flex-wrap gap-2">
            <TestProviderDialog provider={provider} defaultTo={defaultTestRecipient} />
            {provider.feedback.supported ? <FeedbackUrlDialog provider={provider} /> : null}
            {provider.default || disabled ? null : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void onAction("default").catch(() => undefined)}
              >
                <Star data-icon="inline-start" aria-hidden />
                Make default
              </Button>
            )}
            <ProviderFormDialog
              provider={provider}
              open={editing}
              onOpenChange={setEditing}
              trigger={
                <Button variant="ghost" size="sm" aria-label={`Edit ${provider.name}`} title="Edit">
                  <Pencil aria-hidden />
                </Button>
              }
            />
            {disabled ? (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Enable ${provider.name}`}
                title="Enable"
                onClick={() => void onAction("enable").catch(() => undefined)}
              >
                <Play aria-hidden />
              </Button>
            ) : (
              <ConfirmDialog
                trigger={
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Disable ${provider.name}`}
                    title="Disable"
                  >
                    <Pause aria-hidden />
                  </Button>
                }
                title={`Disable “${provider.name}”?`}
                description="Emails that would use this provider wait or fail until it is enabled again or another provider is used."
                confirmLabel="Disable"
                onConfirm={() => onAction("disable")}
              />
            )}
            <ConfirmDialog
              trigger={
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${provider.name}`}
                  title="Delete"
                >
                  <Trash2 aria-hidden />
                </Button>
              }
              title={`Delete “${provider.name}”?`}
              description="Sends that use this provider fail until another provider is chosen. The provider credentials are deleted. This cannot be undone."
              confirmLabel="Delete provider"
              destructive
              onConfirm={() => onAction("delete")}
            />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
