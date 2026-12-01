import {
  PREDICATE_OPERATORS,
  type ComparisonPredicate,
  type ComparisonValue,
  type ConditionNode,
  type GroupNode,
  type Predicate,
  type PredicateNode,
  type PredicateOperator,
  type ValueType,
} from "./types";

let idCounter = 0;

/** Ids only need to be unique within one editor session (React keys). */
export function nextNodeId(): string {
  idCounter += 1;

  return `node-${idCounter}`;
}

export function createCondition(overrides: Partial<ConditionNode> = {}): ConditionNode {
  return {
    kind: "condition",
    id: nextNodeId(),
    path: "contact.attributes.",
    op: "eq",
    valueMode: "literal",
    valueType: "string",
    value: "",
    ...overrides,
  };
}

export function createGroup(overrides: Partial<GroupNode> = {}): GroupNode {
  return {
    kind: "group",
    id: nextNodeId(),
    combinator: "all",
    negate: false,
    children: [],
    ...overrides,
  };
}

export class UnsupportedPredicateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedPredicateError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOperator(value: unknown): value is PredicateOperator {
  return typeof value === "string" && (PREDICATE_OPERATORS as readonly string[]).includes(value);
}

function literalType(value: unknown): ValueType {
  if (typeof value === "number") {
    return "number";
  }

  return typeof value === "boolean" ? "boolean" : "string";
}

function comparisonToCondition(predicate: Record<string, unknown>): ConditionNode {
  const { path, op, value } = predicate;

  if (typeof path !== "string" || !isOperator(op)) {
    throw new UnsupportedPredicateError("A condition needs a `path` and a known `op`.");
  }

  if (isRecord(value)) {
    if (typeof value.path !== "string") {
      throw new UnsupportedPredicateError("Object values must be path references.");
    }

    return createCondition({ path, op, valueMode: "path", value: value.path });
  }

  if (Array.isArray(value)) {
    return createCondition({
      path,
      op,
      valueType: literalType(value[0]),
      value: value.map(String).join(", "),
    });
  }

  if (value === undefined || value === null) {
    return createCondition({ path, op, value: "" });
  }

  return createCondition({
    path,
    op,
    valueType: literalType(value),
    value: typeof value === "string" ? value : JSON.stringify(value),
  });
}

function toNode(predicate: unknown): PredicateNode {
  if (!isRecord(predicate)) {
    throw new UnsupportedPredicateError("Every predicate must be a JSON object.");
  }

  if (Array.isArray(predicate.all) || Array.isArray(predicate.any)) {
    const combinator = Array.isArray(predicate.all) ? "all" : "any";
    const children = (predicate[combinator] as unknown[]).map(toNode);

    return createGroup({ combinator, children });
  }

  if ("not" in predicate) {
    const inner = toNode(predicate.not);

    return inner.kind === "group"
      ? { ...inner, negate: !inner.negate }
      : createGroup({ negate: true, children: [inner] });
  }

  if ("path" in predicate) {
    return comparisonToCondition(predicate);
  }

  throw new UnsupportedPredicateError(
    `Unsupported predicate keys: ${Object.keys(predicate).join(", ")}.`,
  );
}

/**
 * Converts predicate JSON into the editor tree. The root is always a group: `{}` becomes an empty
 * "all" group (matches everyone) and a bare comparison becomes a group with one condition.
 * Throws {@link UnsupportedPredicateError} for shapes the builder cannot represent.
 */
export function predicateToTree(predicate: Predicate | null | undefined): GroupNode {
  if (!predicate || (isRecord(predicate) && Object.keys(predicate).length === 0)) {
    return createGroup();
  }

  const node = toNode(predicate);

  return node.kind === "group" ? node : createGroup({ children: [node] });
}

function parseLiteral(text: string, type: ValueType): string | number | boolean {
  const trimmed = text.trim();

  if (type === "number") {
    return Number(trimmed);
  }

  if (type === "boolean") {
    return trimmed === "true";
  }

  return text;
}

function conditionValue(node: ConditionNode): ComparisonValue | undefined {
  if (node.op === "exists") {
    return undefined;
  }

  if (node.valueMode === "path") {
    return { path: node.value.trim() };
  }

  if (node.op === "in") {
    return node.value
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
      .map((item) => parseLiteral(item, node.valueType));
  }

  return parseLiteral(node.value, node.valueType);
}

function conditionToComparison(node: ConditionNode): ComparisonPredicate {
  const value = conditionValue(node);
  const comparison: ComparisonPredicate = { path: node.path.trim(), op: node.op };

  return value === undefined ? comparison : { ...comparison, value };
}

function fromNode(node: PredicateNode): Predicate {
  if (node.kind === "condition") {
    return conditionToComparison(node);
  }

  const onlyChild = node.children.length === 1 ? node.children[0] : undefined;

  if (node.negate && onlyChild?.kind === "condition") {
    return { not: conditionToComparison(onlyChild) };
  }

  const children = node.children.map(fromNode);
  const group: Predicate = node.combinator === "all" ? { all: children } : { any: children };

  return node.negate ? { not: group } : group;
}

/**
 * Converts the editor tree to predicate JSON. An empty root becomes `{}` (everyone) and a root
 * "all" group with a single condition becomes the bare comparison, matching the contract examples.
 */
export function treeToPredicate(tree: GroupNode): Predicate {
  if (tree.children.length === 0 && !tree.negate) {
    return {};
  }

  const onlyChild = tree.children.length === 1 ? tree.children[0] : undefined;

  if (!tree.negate && tree.combinator === "all" && onlyChild?.kind === "condition") {
    return conditionToComparison(onlyChild);
  }

  return fromNode(tree);
}

/** Immutable update helpers for the editor. */
export function updateNode(
  tree: GroupNode,
  id: string,
  update: (node: PredicateNode) => PredicateNode,
): GroupNode {
  if (tree.id === id) {
    const updated = update(tree);

    return updated.kind === "group" ? updated : tree;
  }

  return {
    ...tree,
    children: tree.children.map((child) => {
      if (child.id === id) {
        return update(child);
      }

      return child.kind === "group" ? updateNode(child, id, update) : child;
    }),
  };
}

export function removeNode(tree: GroupNode, id: string): GroupNode {
  return {
    ...tree,
    children: tree.children
      .filter((child) => child.id !== id)
      .map((child) => (child.kind === "group" ? removeNode(child, id) : child)),
  };
}

export function appendChild(tree: GroupNode, groupId: string, child: PredicateNode): GroupNode {
  return updateNode(tree, groupId, (node) =>
    node.kind === "group" ? { ...node, children: [...node.children, child] } : node,
  );
}

/** Number of conditions in the tree (used for summaries). */
export function countConditions(node: PredicateNode): number {
  return node.kind === "condition"
    ? 1
    : node.children.reduce((total, child) => total + countConditions(child), 0);
}
