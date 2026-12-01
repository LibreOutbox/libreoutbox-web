"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { FormRootError } from "@/components/form/form-root-error";
import { SegmentedControl } from "@/components/segmented-control";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { applyServerFieldErrors } from "@/lib/api/form-errors";

import { decideAuthorization, type AuthorizationRequest } from "../api/oauth";
import {
  defaultConsentValues,
  effectiveScopes,
  grantableScopes,
  requestedScopes,
  withConsentFieldMessages,
} from "../lib/consent";
import { isExpectedRedirect } from "../lib/redirect";
import { consentSchema, type ConsentFormValues } from "../schemas/consent-schema";
import { ConsentSection } from "./consent-section";
import { PermissionLevelList } from "./permission-level-list";
import { PermissionSummary } from "./permission-summary";
import { SingleWorkspace } from "./single-workspace";
import { WorkspaceChecklist } from "./workspace-checklist";

type ConsentFormProps = {
  handle: string;
  request: AuthorizationRequest;
  /** The workspace the user is working in, preselected on a first consent. */
  currentWorkspaceId: string | null;
  /** Navigates the browser to the app (only called with a validated URL). */
  navigate: (url: string) => void;
};

const UNEXPECTED_REDIRECT =
  "The server returned an unexpected address. For your safety you were not redirected.";

const ACCESS_OPTIONS = [
  { value: "all", label: "All permissions" },
  { value: "custom", label: "Custom" },
];

function isAccess(value: string): value is ConsentFormValues["access"] {
  return value === "all" || value === "custom";
}

/** Workspace and permission choice with the allow and cancel decision. */
export function ConsentForm({ handle, request, currentWorkspaceId, navigate }: ConsentFormProps) {
  const schema = useMemo(() => consentSchema(request), [request]);
  const form = useForm<ConsentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaultConsentValues(request, currentWorkspaceId),
  });
  const [pending, setPending] = useState<"deny" | "leaving" | null>(null);
  const workspaceIds = useWatch({ control: form.control, name: "workspaceIds" });
  const access = useWatch({ control: form.control, name: "access" });
  const grantable = grantableScopes(request.workspaces, workspaceIds);
  const someUnavailable =
    workspaceIds.length > 0 && requestedScopes(request).some((scope) => !grantable.has(scope));
  const { errors, isSubmitting } = form.formState;
  const busy = isSubmitting || pending !== null;
  const [onlyWorkspace] = request.workspaces.length === 1 ? request.workspaces : [];

  /** Leaves for the app, but only to the redirect URI the authorization request named. */
  function follow(redirectUri: string) {
    if (!isExpectedRedirect(redirectUri, request.redirectUri)) {
      form.setError("root.server", { type: "server", message: UNEXPECTED_REDIRECT });
      setPending(null);

      return;
    }

    setPending("leaving");
    navigate(redirectUri);
  }

  async function approve(values: ConsentFormValues) {
    try {
      const result = await decideAuthorization(handle, {
        approve: true,
        workspaceIds: values.workspaceIds,
        scopes: effectiveScopes(request, values),
      });
      follow(result.redirectUri);
    } catch (error) {
      applyServerFieldErrors(withConsentFieldMessages(error), form.setError, [
        "workspaceIds",
        "scopes",
      ]);
    }
  }

  async function deny() {
    setPending("deny");
    form.clearErrors("root");

    try {
      const result = await decideAuthorization(handle, { approve: false });
      follow(result.redirectUri);
    } catch (error) {
      applyServerFieldErrors(error, form.setError, []);
      setPending(null);
    }
  }

  const cancelButton = (
    <Button type="button" variant="outline" disabled={busy} onClick={() => void deny()}>
      {pending === "deny" ? <Spinner data-icon="inline-start" /> : null}
      Cancel
    </Button>
  );

  if (request.workspaces.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-center text-sm text-muted-foreground">
          You are not a member of any workspace yet, so there is nothing to connect.
        </p>
        <FormRootError message={errors.root?.server?.message} />
        {cancelButton}
      </div>
    );
  }

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={form.handleSubmit(approve)}>
      <Controller
        control={form.control}
        name="workspaceIds"
        render={({ field, fieldState }) => (
          <ConsentSection
            id="consent-workspaces"
            title={onlyWorkspace ? "Workspace" : "Workspaces"}
            error={fieldState.error?.message}
          >
            {onlyWorkspace ? (
              <SingleWorkspace workspace={onlyWorkspace} />
            ) : (
              <WorkspaceChecklist
                label="Workspaces"
                options={request.workspaces}
                value={field.value}
                onChange={field.onChange}
                disabled={busy}
                invalid={fieldState.invalid}
                errorId="consent-workspaces-error"
              />
            )}
          </ConsentSection>
        )}
      />
      <Controller
        control={form.control}
        name="scopes"
        render={({ field, fieldState }) => (
          <ConsentSection
            id="consent-permissions"
            title="Permissions"
            error={fieldState.error?.message}
            action={
              <SegmentedControl
                aria-label="Permission choice"
                options={ACCESS_OPTIONS}
                value={access}
                onValueChange={(next) => {
                  if (isAccess(next)) {
                    form.setValue("access", next);
                    form.clearErrors("scopes");
                  }
                }}
                disabled={busy}
              />
            }
          >
            {access === "all" ? (
              <PermissionSummary
                groups={request.scopeGroups}
                grantable={grantable}
                hasWorkspace={workspaceIds.length > 0}
              />
            ) : (
              <PermissionLevelList
                groups={request.scopeGroups}
                value={field.value}
                onChange={field.onChange}
                grantable={grantable}
                disabled={busy}
              />
            )}
            {someUnavailable ? (
              <p className="text-xs text-muted-foreground">
                {access === "all"
                  ? "Some requested permissions need a higher role in the selected workspaces."
                  : "Dimmed levels need a higher role in the selected workspaces."}
              </p>
            ) : null}
          </ConsentSection>
        )}
      />
      <div className="flex flex-col gap-3 max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:-mx-4 max-sm:border-t max-sm:bg-card max-sm:px-4 max-sm:py-3">
        <FormRootError message={errors.root?.server?.message} />
        <div className="grid grid-cols-2 gap-2">
          {cancelButton}
          <Button type="submit" disabled={busy}>
            {isSubmitting ? <Spinner data-icon="inline-start" /> : null}
            Allow
          </Button>
        </div>
      </div>
      <p className="-mt-2 text-center text-xs text-muted-foreground">
        You can revoke access at any time in Settings.
      </p>
    </form>
  );
}
