import { validatePath, type PathScope } from "./paths";
import type { ConditionNode, GroupNode, PredicateNode } from "./types";

export type PredicateIssue = { nodeId: string; field: "path" | "value" | "group"; message: string };

const NUMERIC_OPERATORS = new Set(["gt", "gte", "lt", "lte"]);

function validateValue(node: ConditionNode, scopes: readonly PathScope[]): string | null {
  if (node.op === "exists") {
    return null;
  }

  if (node.valueMode === "path") {
    return validatePath(node.value.trim(), scopes);
  }

  const items = node.op === "in" ? node.value.split(",").map((item) => item.trim()) : [node.value];

  if (items.every((item) => item.trim() === "") && node.valueType !== "string") {
    return "Enter a value.";
  }

  if (node.op === "in" && items.filter((item) => item !== "").length === 0) {
    return "Enter at least one value, separated by commas.";
  }

  if (
    node.valueType === "number" &&
    items.some((item) => item.trim() === "" || !Number.isFinite(Number(item)))
  ) {
    return "Enter a number.";
  }

  if (
    node.valueType === "boolean" &&
    items.some((item) => item.trim() !== "true" && item.trim() !== "false")
  ) {
    return "Choose true or false.";
  }

  if (NUMERIC_OPERATORS.has(node.op) && node.valueType === "boolean") {
    return "Comparisons need a number or text (for example an ISO date).";
  }

  return null;
}

function collect(
  node: PredicateNode,
  scopes: readonly PathScope[],
  issues: PredicateIssue[],
  isRoot: boolean,
) {
  if (node.kind === "group") {
    if (!isRoot && node.children.length === 0) {
      issues.push({
        nodeId: node.id,
        field: "group",
        message: "Add a condition or remove this group.",
      });
    }

    node.children.forEach((child) => {
      collect(child, scopes, issues, false);
    });

    return;
  }

  const pathError = validatePath(node.path, scopes);

  if (pathError) {
    issues.push({ nodeId: node.id, field: "path", message: pathError });
  }

  const valueError = validateValue(node, scopes);

  if (valueError) {
    issues.push({ nodeId: node.id, field: "value", message: valueError });
  }
}

/**
 * Validates a builder tree. `scopes` limits the data paths: audiences can only use contact fields,
 * sequence conditions can also read the triggering event and run data.
 */
export function validatePredicateTree(
  tree: GroupNode,
  scopes: readonly PathScope[],
): PredicateIssue[] {
  const issues: PredicateIssue[] = [];

  collect(tree, scopes, issues, true);

  return issues;
}
