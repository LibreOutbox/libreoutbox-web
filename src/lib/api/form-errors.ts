import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import { ApiError, getErrorMessage } from "./errors";

/** Converts `steps[0].name` style API paths to react-hook-form paths (`steps.0.name`). */
export function toFormPath(field: string): string {
  return field.replace(/\[(\w+)\]/g, ".$1").replace(/^\./, "");
}

/**
 * Server field messages are predicates such as "is incorrect" or "must be a valid URL"; under a
 * field's label they read as a sentence: "Is incorrect.".
 */
export function asSentence(message: string): string {
  const trimmed = message.trim();

  if (!trimmed) {
    return trimmed;
  }

  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);

  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

function matchField<T extends FieldValues>(
  field: string,
  knownFields: readonly Path<T>[],
): Path<T> | null {
  const path = toFormPath(field);
  const exact = knownFields.find((known) => known === path);

  if (exact) {
    return exact;
  }

  const topLevel = path.split(".")[0];

  return knownFields.find((known) => known === topLevel) ?? null;
}

/**
 * Maps an API validation error onto react-hook-form fields with `setError`. Field errors that do not
 * match a form field, and non-validation errors, become a `root.server` error so nothing is lost.
 * Returns true when at least one field-level error was applied.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  knownFields: readonly Path<T>[],
): boolean {
  if (!(error instanceof ApiError) || error.fieldErrors.length === 0) {
    setError("root.server", { type: "server", message: getErrorMessage(error) });

    return false;
  }

  const unmatched: string[] = [];
  let applied = false;

  for (const fieldError of error.fieldErrors) {
    const field = matchField(fieldError.field, knownFields);

    if (field) {
      setError(field, { type: fieldError.code, message: asSentence(fieldError.message) });
      applied = true;
    } else {
      unmatched.push(`${fieldError.field}: ${fieldError.message}`);
    }
  }

  if (unmatched.length > 0) {
    setError("root.server", { type: "server", message: unmatched.join("; ") });
  }

  return applied;
}
