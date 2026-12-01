import { z } from "zod";

function isJsonObject(text: string) {
  if (!text.trim()) {
    return true;
  }

  try {
    const parsed = JSON.parse(text) as unknown;

    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed);
  } catch {
    return false;
  }
}

export const startRunSchema = z
  .object({
    contactBy: z.enum(["email", "externalId", "id"]),
    contactValue: z.string().trim().min(1, "Identify the contact."),
    data: z.string().refine(isJsonObject, "Enter a JSON object."),
  })
  .superRefine((values, context) => {
    if (values.contactBy === "email" && !z.email().safeParse(values.contactValue).success) {
      context.addIssue({
        code: "custom",
        path: ["contactValue"],
        message: "Enter a valid email address.",
      });
    }
  });

export type StartRunValues = z.infer<typeof startRunSchema>;

export function toStartRunInput(values: StartRunValues) {
  const contact =
    values.contactBy === "email"
      ? { email: values.contactValue }
      : values.contactBy === "externalId"
        ? { externalId: values.contactValue }
        : { id: values.contactValue };

  return {
    contact,
    data: values.data.trim() ? (JSON.parse(values.data) as Record<string, unknown>) : {},
  };
}
