/**
 * The variables the Insert variable menu offers, grouped by where they come from. The server lists
 * the paths of the chosen contact and of the saved preview data (`GET /templates/{id}/variables`);
 * the data paths are recomputed here from the data being edited, so the menu follows every edit
 * before it is saved.
 */
export type TemplateVariable = { path: string; type: string };

export type VariableGroupKey = "contact" | "data" | "workspace" | "other";

export type VariableOption = TemplateVariable & { hint?: string };

export type VariableGroup = { key: VariableGroupKey; label: string; variables: VariableOption[] };

/** The server returns at most this many paths; the local data paths use the same bound. */
export const MAX_VARIABLES = 500;

const GROUP_LABELS: Record<VariableGroupKey, string> = {
  contact: "Contact",
  data: "Data",
  workspace: "Workspace",
  other: "Other",
};

/** Variables only some sends have; the preview does not provide them. */
const CONTEXT_VARIABLES: readonly VariableOption[] = [
  { path: "campaign.name", type: "string", hint: "Campaign sends only" },
  { path: "event.name", type: "string", hint: "Sequence sends only" },
  { path: "event.data", type: "object", hint: "Sequence sends only" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The JSON type name the server reports for a value. */
export function jsonType(value: unknown): string {
  if (value === null || value === undefined) {
    return "null";
  }

  if (Array.isArray(value)) {
    return "array";
  }

  if (isRecord(value)) {
    return "object";
  }

  return typeof value === "boolean" || typeof value === "number" ? typeof value : "string";
}

/** Paths and types of `data.*`, depth first like the server; lists are not descended into. */
export function collectDataVariables(
  data: Record<string, unknown>,
  limit = MAX_VARIABLES,
): { variables: TemplateVariable[]; truncated: boolean } {
  const variables: TemplateVariable[] = [];

  function visit(value: Record<string, unknown>, prefix: string): boolean {
    for (const [key, child] of Object.entries(value)) {
      if (variables.length >= limit) {
        return false;
      }

      const path = `${prefix}.${key}`;
      variables.push({ path, type: jsonType(child) });

      if (isRecord(child) && !visit(child, path)) {
        return false;
      }
    }

    return true;
  }

  const complete = visit(data, "data");

  return { variables, truncated: !complete };
}

function groupOf(path: string): VariableGroupKey {
  const root = path.split(".")[0] ?? "";

  return root === "contact" || root === "data" || root === "workspace" ? root : "other";
}

/**
 * Groups the server's variables, replacing its `data.*` paths with those of `localData` when the
 * edited data is valid. Bare roots (`contact`, `data`, `workspace`) are left out: printing them is
 * never useful.
 */
export function buildVariableGroups(
  serverVariables: readonly TemplateVariable[],
  localData: Record<string, unknown> | null,
): VariableGroup[] {
  const fromServer =
    localData === null
      ? serverVariables
      : serverVariables.filter((variable) => groupOf(variable.path) !== "data");
  const local = localData === null ? [] : collectDataVariables(localData).variables;
  const seen = new Set<string>();
  const groups = new Map<VariableGroupKey, VariableOption[]>(
    (["contact", "data", "workspace", "other"] as const).map((key) => [key, []]),
  );

  for (const variable of [...fromServer, ...local, ...CONTEXT_VARIABLES]) {
    const isRoot = !variable.path.includes(".") && groupOf(variable.path) !== "other";

    if (isRoot || seen.has(variable.path)) {
      continue;
    }

    seen.add(variable.path);
    groups.get(groupOf(variable.path))?.push(variable);
  }

  return [...groups.entries()].map(([key, variables]) => ({
    key,
    label: GROUP_LABELS[key],
    variables,
  }));
}
