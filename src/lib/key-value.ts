import { z } from "zod";

/** Editable representation of a JSON object (contact attributes, UPDATE_CONTACT step attributes). */
export const KEY_VALUE_TYPES = ["string", "number", "boolean", "null", "json"] as const;
export type KeyValueType = (typeof KEY_VALUE_TYPES)[number];

export type KeyValueRow = { key: string; type: KeyValueType; value: string };

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

function parseJson(value: string): { ok: true; value: JsonValue } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(value) as JsonValue };
  } catch {
    return { ok: false };
  }
}

export const keyValueRowSchema = z.object({
  key: z.string().trim().min(1, "Key is required.").max(100, "Use at most 100 characters."),
  type: z.enum(KEY_VALUE_TYPES),
  value: z.string(),
});

export const keyValueRowsSchema = z.array(keyValueRowSchema).superRefine((rows, context) => {
  const seen = new Set<string>();

  rows.forEach((row, index) => {
    const key = row.key.trim();

    if (seen.has(key)) {
      context.addIssue({ code: "custom", message: "Keys must be unique.", path: [index, "key"] });
    }

    seen.add(key);

    if (row.type === "number" && (row.value.trim() === "" || !Number.isFinite(Number(row.value)))) {
      context.addIssue({ code: "custom", message: "Enter a number.", path: [index, "value"] });
    }

    if (row.type === "boolean" && row.value !== "true" && row.value !== "false") {
      context.addIssue({
        code: "custom",
        message: "Choose true or false.",
        path: [index, "value"],
      });
    }

    if (row.type === "json" && !parseJson(row.value).ok) {
      context.addIssue({ code: "custom", message: "Enter valid JSON.", path: [index, "value"] });
    }
  });
});

function typeOf(value: unknown): KeyValueType {
  if (value === null) {
    return "null";
  }

  if (typeof value === "number") {
    return "number";
  }

  if (typeof value === "boolean") {
    return "boolean";
  }

  return typeof value === "string" ? "string" : "json";
}

export function recordToRows(record: Record<string, unknown> | null | undefined): KeyValueRow[] {
  return Object.entries(record ?? {}).map(([key, value]) => {
    const type = typeOf(value);
    const text =
      type === "string" ? (value as string) : type === "null" ? "" : JSON.stringify(value);

    return { key, type, value: text };
  });
}

function rowValue(row: KeyValueRow): JsonValue {
  switch (row.type) {
    case "string":
      return row.value;
    case "number":
      return Number(row.value);
    case "boolean":
      return row.value === "true";
    case "null":
      return null;
    case "json": {
      const parsed = parseJson(row.value);

      return parsed.ok ? parsed.value : row.value;
    }
  }
}

/** Converts validated rows back to an object. Later duplicates win (validation prevents them). */
export function rowsToRecord(rows: readonly KeyValueRow[]): Record<string, JsonValue> {
  return Object.fromEntries(rows.map((row) => [row.key.trim(), rowValue(row)]));
}

export function emptyRow(): KeyValueRow {
  return { key: "", type: "string", value: "" };
}
