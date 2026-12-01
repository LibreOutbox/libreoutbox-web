"use client";

import { useId } from "react";

import { SegmentedControl } from "@/components/segmented-control";

import type { AuthorizationRequest } from "../api/oauth";
import { requestedScopes } from "../lib/consent";
import {
  currentPermissionLevel,
  permissionLevels,
  withPermissionLevel,
} from "../lib/permission-levels";

type PermissionLevelListProps = {
  groups: AuthorizationRequest["scopeGroups"];
  value: readonly string[];
  onChange: (scopes: string[]) => void;
  /** Scopes the user's role allows in a chosen workspace; other levels are dimmed. */
  grantable: ReadonlySet<string>;
  disabled?: boolean;
};

const UNAVAILABLE = "Your role in the selected workspaces does not allow this.";

/** Custom access: one row per area with its access level (None, View, Edit, ...) as segments. */
export function PermissionLevelList({
  groups,
  value,
  onChange,
  grantable,
  disabled,
}: PermissionLevelListProps) {
  const idPrefix = useId();
  const order = requestedScopes({ scopeGroups: groups });

  return (
    <ul aria-label="Access per area" className="divide-y rounded-lg border">
      {groups.map((group) => {
        const titleId = `${idPrefix}-${group.key}`;
        const levels = permissionLevels(group, grantable);

        return (
          <li
            key={group.key}
            className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <span id={titleId} className="text-sm leading-5 font-medium">
              {group.label}
            </span>
            <SegmentedControl
              aria-labelledby={titleId}
              options={levels.map((level) => ({
                value: level.value,
                label: level.label,
                unavailable: !level.allowed,
                tooltip: level.allowed ? level.description : `${level.description}. ${UNAVAILABLE}`,
              }))}
              value={currentPermissionLevel(group, value, grantable)}
              onValueChange={(level) => {
                onChange(withPermissionLevel(order, value, group, level));
              }}
              disabled={disabled}
              className="max-sm:flex max-sm:w-full"
              itemClassName="max-sm:flex-1 sm:min-w-15 sm:px-2"
            />
          </li>
        );
      })}
    </ul>
  );
}
