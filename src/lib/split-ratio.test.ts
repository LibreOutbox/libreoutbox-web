import { clampRatio, parseStoredRatio, ratioFromKey, ratioFromPointer } from "./split-ratio";

const BOUNDS = { min: 0.3, max: 0.7 };

describe("split ratio", () => {
  it.each([
    [0.1, 0.3],
    [0.5, 0.5],
    [0.9, 0.7],
    [Number.NaN, 0.5],
  ])("given %d, when clamping, then returns %d", (ratio, expected) => {
    // WHEN
    const result = clampRatio(ratio, BOUNDS);

    // THEN
    expect(result).toBeCloseTo(expected);
  });

  it.each([
    [600, 100, 1000, 0.5],
    [100, 100, 1000, 0.3],
    [500, 100, 0, 0.5],
  ])(
    "given the pointer at %d over [%d, +%d], when dragging, then the ratio is %d",
    (x, left, width, expected) => {
      // WHEN
      const ratio = ratioFromPointer(x, left, width, BOUNDS);

      // THEN
      expect(ratio).toBeCloseTo(expected);
    },
  );

  it.each([
    ["ArrowLeft", 0.45],
    ["ArrowRight", 0.55],
    ["Home", 0.3],
    ["End", 0.7],
    ["Enter", null],
  ])("given the key %s at 0.5, when pressed, then the ratio is %s", (key, expected) => {
    // WHEN
    const ratio = ratioFromKey(key, 0.5, BOUNDS);

    // THEN
    if (expected === null) {
      expect(ratio).toBeNull();
    } else {
      expect(ratio).toBeCloseTo(expected);
    }
  });

  it.each([
    [null, 0.5],
    ["abc", 0.5],
    ["0.65", 0.65],
    ["0.99", 0.7],
  ])("given the stored value %j, when reading, then the ratio is %d", (value, expected) => {
    // WHEN
    const ratio = parseStoredRatio(value, 0.5, BOUNDS);

    // THEN
    expect(ratio).toBeCloseTo(expected);
  });
});
