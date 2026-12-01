import { Bot, KeyRound, Server, User, type LucideIcon } from "lucide-react";

import type { AuditEvent } from "../api/audit-events";

type ActorType = AuditEvent["actor"]["type"];

const ACTOR_TYPES: Record<ActorType, { icon: LucideIcon; label: string }> = {
  USER: { icon: User, label: "Person" },
  API_KEY: { icon: KeyRound, label: "API key" },
  OAUTH_CLIENT: { icon: Bot, label: "AI app" },
  SYSTEM: { icon: Server, label: "System" },
};

/** Who performed an audited action: type icon, display name and email or key prefix. */
export function AuditActorCell({ actor }: { actor: AuditEvent["actor"] }) {
  const { icon: Icon, label } = ACTOR_TYPES[actor.type];
  const secondary = actor.type === "API_KEY" ? actor.apiKeyPrefix : actor.email;

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span
        role="img"
        aria-label={label}
        title={label}
        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
      >
        <Icon className="size-3.5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm">{actor.displayName}</p>
        {secondary ? (
          <p
            className={
              actor.type === "API_KEY"
                ? "truncate font-mono text-xs text-muted-foreground"
                : "truncate text-xs text-muted-foreground"
            }
          >
            {secondary}
          </p>
        ) : null}
      </div>
    </div>
  );
}
