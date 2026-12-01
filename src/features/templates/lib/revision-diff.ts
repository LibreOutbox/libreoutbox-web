import { diffLines } from "diff";

export type DiffLine = { kind: "added" | "removed" | "same"; text: string };

/** Line diff between two texts, for comparing revisions with the draft. */
export function lineDiff(before: string, after: string): DiffLine[] {
  const lines: DiffLine[] = [];

  for (const change of diffLines(before, after)) {
    const kind = change.added ? "added" : change.removed ? "removed" : "same";
    const values = change.value.replace(/\n$/, "").split("\n");

    for (const text of values) {
      lines.push({ kind, text });
    }
  }

  return lines;
}

export function hasChanges(lines: readonly DiffLine[]): boolean {
  return lines.some((line) => line.kind !== "same");
}
