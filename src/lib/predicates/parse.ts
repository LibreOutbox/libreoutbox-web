import { PREDICATE_OPERATORS, type Predicate } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Structural check of predicate JSON from the API (values are not checked beyond JSON types). */
export function isPredicate(value: unknown): value is Predicate {
  if (!isRecord(value)) {
    return false;
  }

  const keys = Object.keys(value);

  if (keys.length === 0) {
    return true;
  }

  if ("all" in value || "any" in value) {
    const children = value.all ?? value.any;

    return keys.length === 1 && Array.isArray(children) && children.every(isPredicate);
  }

  if ("not" in value) {
    return keys.length === 1 && isPredicate(value.not);
  }

  return (
    typeof value.path === "string" &&
    PREDICATE_OPERATORS.some((operator) => operator === value.op) &&
    keys.every((key) => key === "path" || key === "op" || key === "value")
  );
}

/**
 * The API types predicates as plain JSON objects. Shapes the builder does not understand are kept
 * for the JSON editor, wrapped as an opaque predicate the tree conversion reports as unsupported.
 */
export function asPredicate(value: Record<string, unknown> | null | undefined): Predicate {
  if (!value) {
    return {};
  }

  return isPredicate(value) ? value : (value as Predicate);
}
