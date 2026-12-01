import { z } from "zod";

import { resourceKeySchema } from "@/lib/resource-key";

import { TEMPLATE_CATEGORIES, type TemplateInput } from "../api/types";

export const templateKeySchema = resourceKeySchema;

export const newTemplateSchema = z.object({
  key: templateKeySchema,
  name: z.string().trim().min(1, "Name is required.").max(100, "Use at most 100 characters."),
  category: z.enum(TEMPLATE_CATEGORIES),
});

export type NewTemplateValues = z.infer<typeof newTemplateSchema>;

export const STARTER_HTML = `<!doctype html>
<html>
  <body style="font-family: system-ui, sans-serif; line-height: 1.5; color: #111;">
    <p>Hi {{default contact.attributes.firstName "there"}},</p>
    <p>Write your message here.</p>
  </body>
</html>`;

export const MARKETING_FOOTER = `<p style="font-size: 12px; color: #666;"><a href="{{unsubscribeUrl}}">Unsubscribe</a></p>`;

export function starterTemplate(values: NewTemplateValues): TemplateInput {
  const html =
    values.category === "MARKETING"
      ? STARTER_HTML.replace("  </body>", `    ${MARKETING_FOOTER}\n  </body>`)
      : STARTER_HTML;

  return { ...values, subject: values.name, html };
}
