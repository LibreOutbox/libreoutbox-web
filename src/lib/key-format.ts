/**
 * Formats of machine keys the server validates (Bean Validation patterns on the request DTOs).
 * Each format can derive a key from a human-readable name and clean up what a user types into a
 * key input, so the value always has the server's shape.
 */
export type KeyFormat = {
  /** The server's pattern, anchored. */
  pattern: RegExp;
  maxLength: number;
  /** Characters allowed anywhere in the key (one character class). */
  allowed: RegExp;
  /** Characters allowed as the first character. */
  first: RegExp;
  /** Replaces spaces and other disallowed characters. */
  separator: string;
  lowercase: boolean;
  /** Human-readable rule, used as the validation message. */
  rule: string;
};

/** Templates, audiences, sequences and webhook endpoints (`ResourceKey`). */
export const RESOURCE_KEY: KeyFormat = {
  pattern: /^[a-z0-9][a-z0-9._-]{0,99}$/,
  maxLength: 100,
  allowed: /[a-z0-9._-]/,
  first: /[a-z0-9]/,
  separator: "-",
  lowercase: true,
  rule: "Use lowercase letters, digits, dots, dashes and underscores, starting with a letter or digit.",
};

/** Event names (`EventNames.PATTERN`), for example `order.completed`. */
export const EVENT_NAME: KeyFormat = {
  pattern: /^[A-Za-z0-9_.:-]{1,100}$/,
  maxLength: 100,
  allowed: /[A-Za-z0-9_.:-]/,
  first: /[A-Za-z0-9_.:-]/,
  separator: "_",
  lowercase: false,
  rule: "Use letters, digits, _ . : and -.",
};

/** Partial and layout keys (`PartialLimits.KEY_PATTERN`), for example `layouts/main`. */
export const PARTIAL_KEY: KeyFormat = {
  pattern: /^(?!(?:__proto__|constructor|prototype)$)[A-Za-z0-9_][A-Za-z0-9_./-]{0,99}$/,
  maxLength: 100,
  allowed: /[A-Za-z0-9_./-]/,
  first: /[A-Za-z0-9_]/,
  separator: "-",
  lowercase: false,
  rule: "Use letters, digits and _ . / -, starting with a letter, digit or _.",
};

/** Sequence step keys (`SequenceDefinitionValidator.STEP_KEY`). */
export const STEP_KEY: KeyFormat = {
  pattern: /^[a-z0-9][a-z0-9_-]{0,63}$/,
  maxLength: 64,
  allowed: /[a-z0-9_-]/,
  first: /[a-z0-9]/,
  separator: "_",
  lowercase: true,
  rule: "Use lowercase letters, digits, - and _, starting with a letter or digit (max 64).",
};

function stripAccents(value: string) {
  return value.normalize("NFKD").replace(/[̀-ͯ]/g, "");
}

function replaceDisallowed(value: string, format: KeyFormat) {
  return Array.from(value, (char) => (format.allowed.test(char) ? char : format.separator)).join(
    "",
  );
}

function dropLeading(value: string, format: KeyFormat) {
  let start = 0;

  while (start < value.length && !format.first.test(value.charAt(start))) {
    start += 1;
  }

  return value.slice(start);
}

/**
 * Cleans what a user types into a key input without fighting the cursor: case is adjusted,
 * disallowed characters become the separator, an invalid first character is dropped and the
 * length is capped. A trailing separator is kept so typing "order " continues as "order-".
 */
export function sanitizeKey(input: string, format: KeyFormat): string {
  const cased = format.lowercase ? stripAccents(input).toLowerCase() : stripAccents(input);

  return dropLeading(replaceDisallowed(cased, format), format).slice(0, format.maxLength);
}

/**
 * Derives a key from a name: `Welcome Email!` → `welcome-email`. Derived keys are always lowercase
 * (the convention for keys, such as `{{> footer}}`), even where the format accepts capitals typed by
 * hand.
 */
export function keyFromName(name: string, format: KeyFormat): string {
  const separator = format.separator;
  const collapsed = sanitizeKey(stripAccents(name.trim()).toLowerCase(), format)
    .split(separator)
    .filter(Boolean)
    .join(separator);

  return trimTrailing(collapsed.slice(0, format.maxLength), separator);
}

function trimTrailing(value: string, separator: string) {
  let end = value.length;

  while (end > 0 && value.charAt(end - 1) === separator) {
    end -= 1;
  }

  return value.slice(0, end);
}

export function isValidKey(value: string, format: KeyFormat): boolean {
  return format.pattern.test(value);
}
