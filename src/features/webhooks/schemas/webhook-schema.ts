import { z } from "zod";

import { resourceKeySchema } from "@/lib/resource-key";

import type { WebhookEndpoint, WebhookEndpointInput } from "../api/webhooks";

export const webhookFormSchema = z.object({
  key: resourceKeySchema,
  name: z.string().trim().min(1, "Name is required.").max(100, "Use at most 100 characters."),
  url: z.url({ protocol: /^https?$/, error: "Enter an absolute http(s) URL." }),
  signingSecret: z
    .string()
    .refine(
      (value) => value === "" || (value.length >= 32 && value.length <= 256),
      "Use 32 to 256 characters, or leave it empty.",
    ),
});

export type WebhookFormValues = z.infer<typeof webhookFormSchema>;

export function toWebhookFormValues(endpoint?: WebhookEndpoint): WebhookFormValues {
  return {
    key: endpoint?.key ?? "",
    name: endpoint?.name ?? "",
    url: endpoint?.url ?? "",
    signingSecret: "",
  };
}

export function toWebhookInput(values: WebhookFormValues): WebhookEndpointInput {
  return {
    key: values.key,
    name: values.name,
    url: values.url,
    ...(values.signingSecret ? { signingSecret: values.signingSecret } : {}),
  };
}
