"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CopyButton } from "@/components/copy-button";
import { InfoTip } from "@/components/info-tip";
import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { useRevalidate } from "@/lib/api/swr";
import { API_KEY_SCOPES, type Permission } from "@/lib/auth/permissions";

import { API_KEYS_PATH, createApiKey } from "../api/api-keys";
import {
  apiKeySchema,
  DEFAULT_SCOPES,
  expiryToIso,
  groupScopes,
  type ApiKeyValues,
} from "../schemas/api-key-schema";

const SCOPE_GROUPS = groupScopes(API_KEY_SCOPES);

/** Creates an API key. The secret is shown once, kept only in component state and cleared on close. */
export function CreateApiKeyDialog() {
  const [open, setOpen] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const revalidate = useRevalidate();
  const form = useForm<ApiKeyValues>({
    resolver: zodResolver(apiKeySchema),
    defaultValues: { name: "", scopes: DEFAULT_SCOPES, expiresAt: "" },
  });

  function changeOpen(next: boolean) {
    setOpen(next);

    if (!next) {
      setSecret(null);
      form.reset();
    }
  }

  async function submit(values: ApiKeyValues) {
    try {
      const expiresAt = expiryToIso(values.expiresAt);
      const result = await createApiKey({
        name: values.name,
        scopes: values.scopes,
        ...(expiresAt ? { expiresAt } : {}),
      });
      setSecret(result.secret);
      await revalidate(API_KEYS_PATH);
      toast.success("API key created");
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["name", "scopes", "expiresAt"]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button>
          <KeyRound data-icon="inline-start" aria-hidden />
          Create API key
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        {secret ? (
          <>
            <DialogHeader>
              <DialogTitle>Your new API key</DialogTitle>
              <DialogDescription>
                Use it as a bearer token: Authorization: Bearer {"<key>"}.
              </DialogDescription>
            </DialogHeader>
            <Alert>
              <AlertTitle>Copy the key now</AlertTitle>
              <AlertDescription>
                It is shown only once. Store it in your secret manager, never in source code.
              </AlertDescription>
            </Alert>
            <div className="flex gap-2">
              <Input
                readOnly
                value={secret}
                aria-label="API key secret"
                className="font-mono text-xs"
                onFocus={(event) => {
                  event.target.select();
                }}
              />
              <CopyButton value={secret} />
            </div>
            <DialogFooter>
              <Button
                onClick={() => {
                  changeOpen(false);
                }}
              >
                I have stored the key
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form noValidate onSubmit={form.handleSubmit(submit)}>
            <DialogHeader>
              <DialogTitle>Create an API key</DialogTitle>
              <DialogDescription>Grant only the scopes the integration needs.</DialogDescription>
            </DialogHeader>
            <FieldGroup className="max-h-[60vh] overflow-y-auto py-4 pr-1">
              <TextField
                control={form.control}
                name="name"
                label="Name"
                placeholder="Production backend"
              />
              <Controller
                control={form.control}
                name="scopes"
                render={({ field, fieldState }) => (
                  <fieldset className="space-y-3">
                    <legend className="mb-2 flex items-center gap-1 text-sm font-medium">
                      Scopes <InfoTip term="scopes" label="About scopes" />
                    </legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {SCOPE_GROUPS.map((group) => (
                        <div key={group.resource} className="space-y-1.5 rounded-md border p-2.5">
                          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {group.resource}
                          </p>
                          {group.scopes.map((scope) => {
                            const id = `scope-${scope}`;
                            const checked = field.value.includes(scope);

                            return (
                              <label
                                key={scope}
                                htmlFor={id}
                                className="flex items-center gap-2 text-sm"
                              >
                                <Checkbox
                                  id={id}
                                  checked={checked}
                                  onCheckedChange={(next) => {
                                    field.onChange(
                                      next === true
                                        ? [...field.value, scope]
                                        : field.value.filter(
                                            (value: Permission) => value !== scope,
                                          ),
                                    );
                                  }}
                                />
                                <code className="font-mono text-xs">{scope}</code>
                              </label>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                    <FieldError errors={[fieldState.error]} />
                  </fieldset>
                )}
              />
              <TextField
                control={form.control}
                name="expiresAt"
                label="Expires on"
                type="date"
                description="Optional."
              />
              <FormRootError message={form.formState.errors.root?.server?.message} />
            </FieldGroup>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  changeOpen(false);
                }}
              >
                Cancel
              </Button>
              <SubmitButton pending={form.formState.isSubmitting}>Create key</SubmitButton>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
