/**
 * True for `null` and `undefined`. Nullable API response fields (`field?: T | null`) may be either:
 * the server omits most nulls today, but the contract allows both, so test for both.
 */
export function isNullish(value: unknown): value is null | undefined {
  return value === null || value === undefined;
}
