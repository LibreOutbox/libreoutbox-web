import type { Template, TemplateUpdate } from "../api/types";

/** The editable content of a template draft, with empty strings instead of nulls. */
export type DraftContent = {
  name: string;
  category: Template["category"];
  subject: string;
  preheader: string;
  html: string;
  text: string;
};

export function toDraftContent(template: Template): DraftContent {
  return {
    name: template.name,
    category: template.category,
    subject: template.subject,
    preheader: template.preheader ?? "",
    html: template.html,
    text: template.text ?? "",
  };
}

/**
 * The PATCH body with only the fields that differ from the saved draft. Empty preheader and text
 * are sent as `""`, which clears them on the server.
 */
export function draftChanges(saved: DraftContent, draft: DraftContent): TemplateUpdate {
  const changes: TemplateUpdate = {};

  for (const key of Object.keys(draft) as (keyof DraftContent)[]) {
    if (draft[key] !== saved[key]) {
      Object.assign(changes, { [key]: draft[key] });
    }
  }

  return changes;
}

export function isSameDraft(left: DraftContent, right: DraftContent): boolean {
  return Object.keys(draftChanges(left, right)).length === 0;
}
