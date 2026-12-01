/** Pure geometry of the resizable split view: the share of the width the first pane takes. */
export type RatioBounds = { min: number; max: number };

export const KEYBOARD_STEP = 0.05;

export function clampRatio(ratio: number, bounds: RatioBounds): number {
  if (!Number.isFinite(ratio)) {
    return (bounds.min + bounds.max) / 2;
  }

  return Math.min(bounds.max, Math.max(bounds.min, ratio));
}

/** The ratio for a pointer at `clientX` over a container starting at `left` and `width` wide. */
export function ratioFromPointer(
  clientX: number,
  left: number,
  width: number,
  bounds: RatioBounds,
): number {
  return width > 0 ? clampRatio((clientX - left) / width, bounds) : clampRatio(0.5, bounds);
}

/** The ratio after a key press on the separator, or null for keys the separator ignores. */
export function ratioFromKey(key: string, ratio: number, bounds: RatioBounds): number | null {
  switch (key) {
    case "ArrowLeft":
      return clampRatio(ratio - KEYBOARD_STEP, bounds);
    case "ArrowRight":
      return clampRatio(ratio + KEYBOARD_STEP, bounds);
    case "Home":
      return bounds.min;
    case "End":
      return bounds.max;
    default:
      return null;
  }
}

/** Reads a stored ratio, falling back when it is missing or malformed. */
export function parseStoredRatio(value: string | null, fallback: number, bounds: RatioBounds) {
  const parsed = value === null ? Number.NaN : Number(value);

  return Number.isFinite(parsed) ? clampRatio(parsed, bounds) : clampRatio(fallback, bounds);
}
