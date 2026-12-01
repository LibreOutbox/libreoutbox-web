import { z } from "zod";

export const grantWorkspacesSchema = z.object({
  workspaceIds: z
    .array(z.string())
    .min(1, "Choose at least one workspace. To remove every workspace, disconnect the app.")
    .max(100, "Choose at most 100 workspaces."),
});

export type GrantWorkspacesValues = z.infer<typeof grantWorkspacesSchema>;
