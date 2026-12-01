import { z } from "zod";

import type { AuthorizationRequest } from "../api/oauth";
import { effectiveScopes } from "../lib/consent";

/**
 * The consent form. "All" access grants every requested permission a chosen workspace's role
 * allows; "custom" access the chosen ones among them. Either way at least one must remain.
 */
export function consentSchema(request: Pick<AuthorizationRequest, "scopeGroups" | "workspaces">) {
  return z
    .object({
      workspaceIds: z
        .array(z.string())
        .min(1, "Choose at least one workspace.")
        .max(100, "Choose at most 100 workspaces."),
      access: z.enum(["all", "custom"]),
      scopes: z.array(z.string()),
    })
    .superRefine((values, context) => {
      if (values.workspaceIds.length > 0 && effectiveScopes(request, values).length === 0) {
        context.addIssue({
          code: "custom",
          path: ["scopes"],
          message:
            values.access === "all"
              ? "Your role in the selected workspaces allows none of the requested permissions."
              : "Choose at least one permission your role allows.",
        });
      }
    });
}

export type ConsentFormValues = z.infer<ReturnType<typeof consentSchema>>;
