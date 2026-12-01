/**
 * Starter preview data for a template whose preview context was never saved: one sample value for
 * every `data.*` path the renderer detected in the draft (`template.variables`).
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function setPath(target: Record<string, unknown>, segments: readonly string[], sample: string) {
  const [head, ...rest] = segments;

  if (!head) {
    return;
  }

  const isList = head.endsWith("[]");
  const key = isList ? head.slice(0, -2) : head;

  if (rest.length === 0) {
    if (!(key in target)) {
      target[key] = isList ? [sample] : sample;
    }

    return;
  }

  if (isList) {
    const list = Array.isArray(target[key]) ? (target[key] as unknown[]) : [{}];
    const first = isRecord(list[0]) ? list[0] : {};
    setPath(first, rest, sample);
    target[key] = [first];

    return;
  }

  const child = isRecord(target[key]) ? target[key] : {};
  setPath(child, rest, sample);
  target[key] = child;
}

export function sampleDataFromVariables(
  variables: readonly string[] | null | undefined,
): Record<string, unknown> {
  const data: Record<string, unknown> = {};

  for (const variable of variables ?? []) {
    const [root, ...rest] = variable.split(".");
    const name = rest.at(-1)?.replace("[]", "") ?? "value";

    if (root === "data" && rest.length > 0) {
      setPath(data, rest, `Sample ${name}`);
    }
  }

  return data;
}
