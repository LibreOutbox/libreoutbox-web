import type { AuthorizationRequest } from "../api/oauth";
import { describeScope, scopeActionLabel } from "./scopes";

type ScopeGroup = AuthorizationRequest["scopeGroups"][number];

/** The level that grants nothing in an area. */
export const NO_ACCESS = "none";

export type PermissionLevel = {
  /** `NO_ACCESS` or the area's highest scope at this level. */
  value: string;
  label: string;
  description: string;
  /** Every scope of the area this level grants. */
  scopes: string[];
  /** Whether the role allows the level in a chosen workspace. */
  allowed: boolean;
};

/**
 * The access levels of one area: "None", then one level per requested scope in the server's order
 * (view, edit, publish, ...), each including the ones before it. The server sorts an area's scopes
 * from the least to the most powerful, and every role that allows a scope also allows the scopes
 * before it, so a level is a natural step up rather than an unrelated switch.
 */
export function permissionLevels(
  group: ScopeGroup,
  grantable: ReadonlySet<string>,
): PermissionLevel[] {
  return [
    {
      value: NO_ACCESS,
      label: "None",
      description: `No access to ${group.label.toLowerCase()}`,
      scopes: [],
      allowed: true,
    },
    ...group.scopes.map(({ scope, description }, index) => ({
      value: scope,
      label: scopeActionLabel(scope),
      description: describeScope(scope, description),
      scopes: group.scopes.slice(0, index + 1).map((item) => item.scope),
      allowed: grantable.has(scope),
    })),
  ];
}

/** The level shown for an area: its highest scope that is chosen and grantable, else "None". */
export function currentPermissionLevel(
  group: ScopeGroup,
  scopes: readonly string[],
  grantable: ReadonlySet<string>,
): string {
  const chosen = new Set(scopes);
  const highest = group.scopes.findLast(({ scope }) => chosen.has(scope) && grantable.has(scope));

  return highest?.scope ?? NO_ACCESS;
}

/**
 * Replaces an area's scopes with those of `level`, keeping the other areas' choices and the
 * requested order (`order`).
 */
export function withPermissionLevel(
  order: readonly string[],
  scopes: readonly string[],
  group: ScopeGroup,
  level: string,
): string[] {
  const area = new Set(group.scopes.map(({ scope }) => scope));
  const index = group.scopes.findIndex(({ scope }) => scope === level);
  const next = new Set(scopes.filter((scope) => !area.has(scope)));

  for (const item of group.scopes.slice(0, index + 1)) {
    next.add(item.scope);
  }

  return order.filter((scope) => next.has(scope));
}
