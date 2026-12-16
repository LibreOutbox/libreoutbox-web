import type { Path } from "react-hook-form";
import { z } from "zod";

import { emailSchema } from "@/lib/auth/session-schema";
import { isNullish } from "@/lib/nullish";

import type {
  Provider,
  CreateProviderInput,
  ProviderSetting,
  ProviderType,
  UpdateProviderInput,
} from "../api/providers";

export type TrackingSource = Provider["trackingSource"];

export const TRACKING_SOURCES = [
  "LIBREOUTBOX",
  "PROVIDER",
] as const satisfies readonly TrackingSource[];

export type ProviderFormValues = {
  name: string;
  fromEmail: string;
  fromName: string;
  replyTo: string;
  /** Kept as text so "empty" (server default) is distinct from 0. */
  maxSendsPerSecond: string;
  settings: Record<string, string | boolean>;
  /** Who tracks opens and clicks; only offered for types with engagement feedback. */
  trackingSource: TrackingSource;
  /** Secrets the user asked to remove (only optional ones). */
  clearSecrets: Record<string, boolean | undefined>;
};

const optionalEmail = z.union([z.literal(""), emailSchema]);

function isStored(setting: ProviderSetting, provider: Provider | undefined) {
  return Boolean(provider?.configuredSecrets.includes(setting.name));
}

function settingSchema(setting: ProviderSetting, provider: Provider | undefined) {
  if (setting.type === "BOOLEAN") {
    return z.boolean();
  }

  const required = setting.required && !(setting.secret && isStored(setting, provider));
  let text = z.string().trim();

  if (setting.maxLength > 0) {
    text = text.max(setting.maxLength, `Use at most ${String(setting.maxLength)} characters.`);
  }

  const base = required ? text.min(1, `${setting.label} is required.`) : text;

  if (setting.type === "INTEGER") {
    return base.refine((value) => {
      if (value === "") {
        return true;
      }

      const number = Number(value);

      return (
        Number.isInteger(number) &&
        (isNullish(setting.min) || number >= setting.min) &&
        (isNullish(setting.max) || number <= setting.max)
      );
    }, integerMessage(setting));
  }

  if (setting.type === "ENUM") {
    const allowed = setting.allowedValues;

    return base.refine(
      (value) => value === "" || allowed.includes(value),
      "Choose one of the options.",
    );
  }

  return base;
}

function integerMessage(setting: ProviderSetting) {
  if (!isNullish(setting.min) && !isNullish(setting.max)) {
    return `Enter a whole number from ${String(setting.min)} to ${String(setting.max)}.`;
  }

  return "Enter a whole number.";
}

/** The form schema for a provider type, built from its setting fields. */
export function providerFormSchema(providerType: ProviderType, provider?: Provider) {
  return z.object({
    name: z.string().trim().min(1, "Name is required.").max(100, "Use at most 100 characters."),
    fromEmail: emailSchema,
    fromName: z.string().max(100, "Use at most 100 characters."),
    replyTo: optionalEmail,
    maxSendsPerSecond: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 100_000),
        "Enter a whole number from 1 to 100,000, or leave empty for the server default.",
      ),
    settings: z.object(
      Object.fromEntries(
        providerType.settings.map((setting) => [setting.name, settingSchema(setting, provider)]),
      ),
    ),
    trackingSource: z
      .enum(TRACKING_SOURCES)
      .refine(
        (value) => value === "LIBREOUTBOX" || providerType.engagementFeedback,
        `${providerType.displayName} does not report opens and clicks.`,
      ),
    clearSecrets: z.record(z.string(), z.boolean().optional()),
  });
}

function initialSetting(
  setting: ProviderSetting,
  provider: Provider | undefined,
): string | boolean {
  if (setting.secret) {
    return "";
  }

  const stored = provider?.settings[setting.name] ?? setting.defaultValue;

  if (setting.type === "BOOLEAN") {
    return stored === true;
  }

  return typeof stored === "string" || typeof stored === "number" ? String(stored) : "";
}

export function toProviderFormValues(
  providerType: ProviderType,
  provider?: Provider,
): ProviderFormValues {
  return {
    name: provider?.name ?? "",
    fromEmail: provider?.fromEmail ?? "",
    fromName: provider?.fromName ?? "",
    replyTo: provider?.replyTo ?? "",
    maxSendsPerSecond: provider?.maxSendsPerSecond ? String(provider.maxSendsPerSecond) : "",
    settings: Object.fromEntries(
      providerType.settings.map((setting) => [setting.name, initialSetting(setting, provider)]),
    ),
    // Only select provider tracking when the type explicitly advertises it as the default.
    trackingSource:
      provider?.trackingSource ??
      (providerType.engagementFeedback && providerType.defaultTrackingSource === "PROVIDER"
        ? "PROVIDER"
        : "LIBREOUTBOX"),
    clearSecrets: Object.fromEntries(
      providerType.settings
        .filter((setting) => setting.secret)
        .map((setting) => [setting.name, false]),
    ),
  };
}

function settingValue(setting: ProviderSetting, value: string | boolean | undefined): unknown {
  if (setting.type === "BOOLEAN") {
    return value === true;
  }

  const text = typeof value === "string" ? value.trim() : "";

  if (text === "") {
    return undefined;
  }

  return setting.type === "INTEGER" ? Number(text) : text;
}

export function toCreateInput(
  providerType: ProviderType,
  values: ProviderFormValues,
): CreateProviderInput {
  const settings: Record<string, unknown> = {};

  for (const setting of providerType.settings) {
    const value = settingValue(setting, values.settings[setting.name]);

    if (value !== undefined) {
      settings[setting.name] = value;
    }
  }

  return {
    name: values.name.trim(),
    type: providerType.type,
    fromEmail: values.fromEmail.trim(),
    ...(values.fromName.trim() ? { fromName: values.fromName.trim() } : {}),
    ...(values.replyTo.trim() ? { replyTo: values.replyTo.trim() } : {}),
    ...(values.maxSendsPerSecond ? { maxSendsPerSecond: Number(values.maxSendsPerSecond) } : {}),
    ...(providerType.engagementFeedback ? { trackingSource: values.trackingSource } : {}),
    settings,
  };
}

/**
 * PATCH body: changed fields only. Secrets are write-only: an empty field keeps the stored secret,
 * a new value replaces it and "remove" sends `""`. Emptied optional settings are sent as `null`.
 */
export function toUpdateInput(
  providerType: ProviderType,
  provider: Provider,
  values: ProviderFormValues,
): UpdateProviderInput {
  const settings: Record<string, unknown> = {};

  for (const setting of providerType.settings) {
    const value = settingValue(setting, values.settings[setting.name]);

    if (setting.secret) {
      if (value !== undefined) {
        settings[setting.name] = value;
      } else if (values.clearSecrets[setting.name]) {
        settings[setting.name] = "";
      }

      continue;
    }

    const stored = provider.settings[setting.name];

    if (value === undefined) {
      if (!isNullish(stored)) {
        settings[setting.name] = null;
      }
    } else if (value !== stored) {
      settings[setting.name] = value;
    }
  }

  const rate = values.maxSendsPerSecond ? Number(values.maxSendsPerSecond) : 0;
  const update: UpdateProviderInput = {};

  if (values.name.trim() !== provider.name) {
    update.name = values.name.trim();
  }

  if (values.fromEmail.trim() !== provider.fromEmail) {
    update.fromEmail = values.fromEmail.trim();
  }

  if (values.fromName.trim() !== (provider.fromName ?? "")) {
    update.fromName = values.fromName.trim();
  }

  if (values.replyTo.trim() !== (provider.replyTo ?? "")) {
    update.replyTo = values.replyTo.trim();
  }

  if (rate !== (provider.maxSendsPerSecond ?? 0)) {
    update.maxSendsPerSecond = rate;
  }

  if (values.trackingSource !== provider.trackingSource) {
    update.trackingSource = values.trackingSource;
  }

  if (Object.keys(settings).length > 0) {
    update.settings = settings;
  }

  return update;
}

/** react-hook-form paths for server field errors (`settings.host`, `smtp.host` → `settings.host`). */
export function knownProviderFields(providerType: ProviderType): Path<ProviderFormValues>[] {
  return [
    "name",
    "fromEmail",
    "fromName",
    "replyTo",
    "maxSendsPerSecond",
    "trackingSource",
    ...providerType.settings.map((setting): `settings.${string}` => `settings.${setting.name}`),
  ];
}
