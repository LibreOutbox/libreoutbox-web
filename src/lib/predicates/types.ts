/** Predicate JSON from the API contract, shared by audiences and sequence CONDITION steps. */
export const PREDICATE_OPERATORS = [
  "eq",
  "ne",
  "in",
  "contains",
  "startsWith",
  "gt",
  "gte",
  "lt",
  "lte",
  "exists",
] as const;

export type PredicateOperator = (typeof PREDICATE_OPERATORS)[number];

export type PathReference = { path: string };

export type ComparisonValue =
  string | number | boolean | null | PathReference | (string | number | boolean)[];

export type ComparisonPredicate = { path: string; op: PredicateOperator; value?: ComparisonValue };

export type Predicate =
  | { all: Predicate[] }
  | { any: Predicate[] }
  | { not: Predicate }
  | ComparisonPredicate
  | Record<string, never>;

export const OPERATOR_LABELS: Record<PredicateOperator, string> = {
  eq: "equals",
  ne: "does not equal",
  in: "is one of",
  contains: "contains",
  startsWith: "starts with",
  gt: "greater than",
  gte: "greater than or equal",
  lt: "less than",
  lte: "less than or equal",
  exists: "exists",
};

/** Builder tree used by the predicate editor UI. */
export type ValueType = "string" | "number" | "boolean";
export type ValueMode = "literal" | "path";

export type ConditionNode = {
  kind: "condition";
  id: string;
  path: string;
  op: PredicateOperator;
  valueMode: ValueMode;
  valueType: ValueType;
  /** Literal value as text; comma-separated for `in`; a path when `valueMode` is `path`. */
  value: string;
};

export type GroupNode = {
  kind: "group";
  id: string;
  combinator: "all" | "any";
  negate: boolean;
  children: PredicateNode[];
};

export type PredicateNode = ConditionNode | GroupNode;
