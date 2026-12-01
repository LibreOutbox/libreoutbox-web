/**
 * Builds the text the editor toolbar inserts. An insertion carries the range to select afterwards,
 * relative to where it was inserted: a placeholder to type over, the wrapped selection, or a caret.
 */
export type Insertion = { text: string; selectFrom: number; selectTo: number };

const PLACEHOLDER = /\$\{([^}]*)\}|\$\|/g;

/** A Handlebars path (`data.order.id`, `this.name`, `@index`), optionally in `{{ }}`. */
const PATH = /^(?:\{\{\s*)?([A-Za-z_@][\w@.\-[\]/]*)(?:\s*\}\})?$/;

function caretAtEnd(text: string): Insertion {
  return { text, selectFrom: text.length, selectTo: text.length };
}

/**
 * Expands a helper snippet (see `helper-catalog.ts`): `${name}` placeholders and the `$|` body.
 * The selection becomes the block body; for helpers without a body a selected path (`data.total`
 * or `{{data.total}}`) becomes the first argument, and other selected text is kept in front.
 */
export function expandSnippet(template: string, selection: string): Insertion {
  const hasBody = template.includes("$|");
  const path = hasBody ? null : (PATH.exec(selection.trim())?.[1] ?? null);
  const prefix = !hasBody && path === null ? selection : "";
  let text = prefix;
  let firstPlaceholder: [number, number] | null = null;
  let body: [number, number] | null = null;
  let filledArgument = path === null;
  let last = 0;

  for (const match of template.matchAll(PLACEHOLDER)) {
    text += template.slice(last, match.index);
    last = match.index + match[0].length;

    if (match[0] === "$|") {
      body = [text.length, text.length + selection.length];
      text += selection;
      continue;
    }

    const value = !filledArgument && path !== null ? path : (match[1] ?? "");

    if (filledArgument && firstPlaceholder === null) {
      firstPlaceholder = [text.length, text.length + value.length];
    }

    filledArgument = true;
    text += value;
  }

  text += template.slice(last);

  const [selectFrom, selectTo] = firstPlaceholder ?? body ?? [text.length, text.length];

  return { text, selectFrom, selectTo };
}

/** `open`, then the selection (selected again afterwards) or an empty line for the caret, then `close`. */
export function wrapBlock(open: string, close: string, selection: string): Insertion {
  const start = `${open}\n`;

  return {
    text: `${start}${selection}\n${close}`,
    selectFrom: start.length,
    selectTo: start.length + selection.length,
  };
}

/**
 * A layout wraps content: `{{#> name}}…{{/name}}`, with `{{> @partial-block}}` in the layout marking
 * where the content goes (libreoutbox-renderer `src/engine/analysis/ast-rules.ts`, PartialBlockStatement).
 */
export function layoutInsertion(name: string, selection: string): Insertion {
  return wrapBlock(`{{#> ${name}}}`, `{{/${name}}}`, selection);
}

export function partialInsertion(name: string): Insertion {
  return caretAtEnd(`{{> ${name}}}`);
}

const SIMPLE_SEGMENT = /^[A-Za-z_$][\w$-]*$/;

/** A dotted variable path as a Handlebars expression; other keys use segment literals (`[first name]`). */
export function toHandlebarsPath(path: string): string {
  return path
    .split(".")
    .map((segment, index) =>
      SIMPLE_SEGMENT.test(segment) || (index === 0 && segment.startsWith("@"))
        ? segment
        : `[${segment}]`,
    )
    .join(".");
}

/** `{{path}}`, or an `#each` block for lists, wrapping the selection. */
export function variableInsertion(
  variable: { path: string; type: string },
  selection: string,
): Insertion {
  const expression = toHandlebarsPath(variable.path);

  if (variable.type === "array") {
    return wrapBlock(`{{#each ${expression} as |item|}}`, "{{/each}}", selection);
  }

  return caretAtEnd(`{{${expression}}}`);
}

/** Single-line fields (subject, preheader) cannot hold line breaks: drops them, keeping the selection. */
export function toSingleLine(insertion: Insertion): Insertion {
  const removedBefore = (offset: number) =>
    (insertion.text.slice(0, offset).match(/\n/g) ?? []).length;

  return {
    text: insertion.text.replace(/\n/g, ""),
    selectFrom: insertion.selectFrom - removedBefore(insertion.selectFrom),
    selectTo: insertion.selectTo - removedBefore(insertion.selectTo),
  };
}

/** Replaces `from`–`to` of `value` with the insertion and returns the new value and selection. */
export function applyInsertion(value: string, from: number, to: number, insertion: Insertion) {
  return {
    value: `${value.slice(0, from)}${insertion.text}${value.slice(to)}`,
    selectionStart: from + insertion.selectFrom,
    selectionEnd: from + insertion.selectTo,
  };
}
