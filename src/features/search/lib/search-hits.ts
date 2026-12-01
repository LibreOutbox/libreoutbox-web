import type { SearchHit, SearchHitType } from "../api/search";

/** Group headings in the server's fixed order. */
export const SEARCH_GROUP_LABELS: Record<SearchHitType, string> = {
  CONTACT: "Contacts",
  MESSAGE: "Messages",
  EVENT: "Events",
  CAMPAIGN: "Campaigns",
  TEMPLATE: "Templates",
  SEQUENCE: "Sequences",
  AUDIENCE: "Audiences",
  WEBHOOK: "Webhook endpoints",
};

const ORDER = Object.keys(SEARCH_GROUP_LABELS) as SearchHitType[];

export type SearchGroup = { type: SearchHitType; label: string; hits: SearchHit[] };

/** Groups hits by type, in the server's order, leaving out empty groups. */
export function groupSearchHits(hits: readonly SearchHit[]): SearchGroup[] {
  return ORDER.map((type) => ({
    type,
    label: SEARCH_GROUP_LABELS[type],
    hits: hits.filter((hit) => hit.type === type),
  })).filter((group) => group.hits.length > 0);
}

/** Where a hit opens. Events and webhook endpoints have no detail page; their lists filter by id. */
export function searchHitHref(hit: Pick<SearchHit, "type" | "id">): string {
  const id = encodeURIComponent(hit.id);

  switch (hit.type) {
    case "CONTACT":
      return `/contacts/${id}`;
    case "MESSAGE":
      return `/messages/${id}`;
    case "EVENT":
      return `/events?q=${id}`;
    case "CAMPAIGN":
      return `/campaigns/${id}`;
    case "TEMPLATE":
      return `/templates/${id}`;
    case "SEQUENCE":
      return `/sequences/${id}`;
    case "AUDIENCE":
      return `/audiences/${id}`;
    case "WEBHOOK":
      return `/settings/webhooks?q=${id}`;
  }
}

/** Whether a keyboard event is the quick-search shortcut (Cmd+K on macOS, Ctrl+K elsewhere). */
export function isQuickSearchShortcut(
  event: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">,
): boolean {
  return (
    event.key.toLowerCase() === "k" &&
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    !event.shiftKey
  );
}
