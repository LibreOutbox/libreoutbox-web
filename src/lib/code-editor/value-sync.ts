/**
 * Keeps a CodeMirror document and a React `value` prop in sync without fighting the user.
 *
 * Root cause of the "cursor jumps while typing" bug: the editor was a controlled component whose
 * `value` prop was written back into the document whenever it differed from it. React commits
 * renders asynchronously, so while typing quickly the prop often carries an *older* text than the
 * document (the echo of a previous keystroke). The wrapper then replaced the whole document with
 * that stale text, which moved the cursor and dropped the characters typed in between.
 *
 * The fix: the editor owns its document. Every text it emits is remembered; a `value` prop that is
 * one of those texts is an echo and is ignored. Only a genuinely external value (a reset, an
 * "insert variable" helper, a server reload) is applied, and then as a minimal change so the
 * cursor stays where it was whenever possible.
 */
export class EditorValueSync {
  private readonly emitted: string[] = [];

  constructor(private readonly maxRemembered = 100) {}

  /** Call with every text the editor reports to its `onChange`. */
  recordEmitted(text: string): void {
    this.emitted.push(text);

    if (this.emitted.length > this.maxRemembered) {
      this.emitted.shift();
    }
  }

  /**
   * Decides whether an incoming prop value must be written into the document. Returns false for
   * echoes of the editor's own changes (current or stale) and when the document already matches.
   */
  shouldApply(value: string, documentText: string): boolean {
    const echoIndex = this.emitted.lastIndexOf(value);

    if (echoIndex >= 0) {
      this.emitted.splice(0, echoIndex + 1);

      return false;
    }

    if (value === documentText) {
      this.emitted.length = 0;

      return false;
    }

    this.emitted.length = 0;

    return true;
  }
}

export type TextChange = { from: number; to: number; insert: string };

/** The smallest single replacement turning `current` into `next` (common prefix and suffix kept). */
export function minimalChange(current: string, next: string): TextChange {
  let start = 0;
  const maxStart = Math.min(current.length, next.length);

  while (start < maxStart && current.charCodeAt(start) === next.charCodeAt(start)) {
    start += 1;
  }

  let currentEnd = current.length;
  let nextEnd = next.length;

  while (
    currentEnd > start &&
    nextEnd > start &&
    current.charCodeAt(currentEnd - 1) === next.charCodeAt(nextEnd - 1)
  ) {
    currentEnd -= 1;
    nextEnd -= 1;
  }

  return { from: start, to: currentEnd, insert: next.slice(start, nextEnd) };
}

/** Converts a 1-based line and column into a document offset, clamped to the text. */
export function offsetOf(text: string, line: number, column: number): number {
  const lines = text.split("\n");
  const lineIndex = Math.min(Math.max(line, 1), lines.length) - 1;
  let offset = 0;

  for (let index = 0; index < lineIndex; index += 1) {
    offset += (lines[index]?.length ?? 0) + 1;
  }

  const lineLength = lines[lineIndex]?.length ?? 0;

  return offset + Math.min(Math.max(column, 1) - 1, lineLength);
}
