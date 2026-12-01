/**
 * The preview data JSON editor's validation. The limits mirror the server's `JsonLimits` for the
 * preview context: at most 64 K characters as compact JSON, 8 levels and 200 keys in total.
 */
export const PREVIEW_DATA_LIMITS = { maxChars: 64 * 1024, maxDepth: 8, maxKeys: 200 } as const;

export type ParsedPreviewData =
  | { ok: true; value: Record<string, unknown>; chars: number }
  | { ok: false; error: string; chars: number | null };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The first violated structural limit (depth counts the top-level object as level 1). */
function structureViolation(value: unknown, depth: number, keys: { count: number }): string | null {
  if (depth > PREVIEW_DATA_LIMITS.maxDepth) {
    return `Nest at most ${String(PREVIEW_DATA_LIMITS.maxDepth)} levels deep.`;
  }

  const children = isRecord(value) ? Object.values(value) : Array.isArray(value) ? value : [];

  if (isRecord(value)) {
    keys.count += Object.keys(value).length;

    if (keys.count > PREVIEW_DATA_LIMITS.maxKeys) {
      return `Use at most ${String(PREVIEW_DATA_LIMITS.maxKeys)} keys in total.`;
    }
  }

  for (const child of children) {
    const violation = structureViolation(child, depth + 1, keys);

    if (violation) {
      return violation;
    }
  }

  return null;
}

/** Parses the editor text; an empty editor is an empty object. */
export function parsePreviewData(text: string): ParsedPreviewData {
  if (!text.trim()) {
    return { ok: true, value: {}, chars: 2 };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const detail = error instanceof SyntaxError ? ` ${error.message}` : "";

    return { ok: false, error: `Not valid JSON.${detail}`, chars: null };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: "The data must be a JSON object, like {}.", chars: null };
  }

  const chars = JSON.stringify(parsed).length;
  const violation = structureViolation(parsed, 1, { count: 0 });

  if (violation) {
    return { ok: false, error: violation, chars };
  }

  if (chars > PREVIEW_DATA_LIMITS.maxChars) {
    return { ok: false, error: "The data is larger than 64 KB.", chars };
  }

  return { ok: true, value: parsed, chars };
}

/** Pretty-printed JSON for the editor. */
export function formatPreviewData(value: Record<string, unknown>): string {
  return JSON.stringify(value, null, 2);
}

/** "1.2 KB of 64 KB", for the size feedback under the editor. */
export function describeDataSize(chars: number): string {
  const kilobytes = chars / 1024;
  const size = chars < 1024 ? `${String(chars)} B` : `${kilobytes.toFixed(1)} KB`;

  return `${size} of 64 KB`;
}
