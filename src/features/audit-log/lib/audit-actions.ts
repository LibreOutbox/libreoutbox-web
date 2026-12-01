/** Readable names of audit actions; unknown actions are prettified by {@link describeAction}. */
const ACTION_LABELS: Record<string, string> = {
  "api_key.created": "Created API key",
  "api_key.revoked": "Revoked API key",
  "campaign.launched": "Launched campaign",
  "campaign.started": "Started sending campaign",
  "campaign.completed": "Campaign completed",
  "campaign.paused": "Paused campaign",
  "campaign.auto_paused": "Campaign paused by guardrails",
  "campaign.resumed": "Resumed campaign",
  "campaign.cancelled": "Cancelled campaign",
  "campaign.unscheduled": "Unscheduled campaign",
  "campaign.deleted": "Deleted campaign",
  "contact.deleted": "Deleted contact",
  "invitation.created": "Invited member",
  "invitation.revoked": "Revoked invitation",
  "member.joined": "Member joined",
  "member.left": "Member left",
  "member.removed": "Removed member",
  "member.role_changed": "Changed member role",
  "partial.created": "Created partial",
  "partial.revised": "Saved partial revision",
  "partial.deleted": "Deleted partial",
  "provider.created": "Created provider",
  "provider.updated": "Updated provider",
  "provider.deleted": "Deleted provider",
  "provider.default_changed": "Changed default provider",
  "provider.feedback_url_rotated": "Rotated provider webhook URL",
  "sequence.published": "Published sequence",
  "sequence.deleted": "Deleted sequence",
  "suppression.created": "Suppressed address",
  "suppression.deleted": "Removed suppression",
  "template.published": "Published template",
  "template.deleted": "Deleted template",
  "webhook_endpoint.created": "Created webhook endpoint",
  "webhook_endpoint.updated": "Updated webhook endpoint",
  "webhook_endpoint.deleted": "Deleted webhook endpoint",
  "oauth.client.authorized": "Connected AI app",
  "oauth.grant.workspace_added": "Gave AI app access to workspace",
  "oauth.grant.workspace_removed": "Removed AI app access to workspace",
  "oauth.grant.revoked": "Disconnected AI app",
  "oauth.grant.revoked_by_client": "AI app disconnected itself",
  "oauth.grant.revoked_token_reuse": "Disconnected AI app after token reuse",
};

function words(value: string): string {
  return value.replace(/[_-]+/g, " ").trim();
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * A human-readable action: a known label, or a prettified fallback where a one-word past-tense last part
 * becomes the verb (`api_key.rotated` → "Rotated api key").
 */
export function describeAction(action: string): string {
  const known = ACTION_LABELS[action];

  if (known) {
    return known;
  }

  const parts = action.split(".").filter(Boolean);
  const verb = parts.at(-1) ?? action;

  if (parts.length > 1 && /^[a-z]+ed$/.test(verb)) {
    return capitalize(`${words(verb)} ${parts.slice(0, -1).map(words).join(" ")}`);
  }

  return capitalize(parts.map(words).join(" ")) || action;
}

/** A readable target type (`webhook_endpoint` → "Webhook endpoint"). */
export function describeTargetType(targetType: string): string {
  return targetType === "api_key" ? "API key" : capitalize(words(targetType.replace(/\./g, " ")));
}
