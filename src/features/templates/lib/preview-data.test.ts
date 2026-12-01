import {
  describeDataSize,
  formatPreviewData,
  parsePreviewData,
  PREVIEW_DATA_LIMITS,
} from "./preview-data";

function nested(depth: number): Record<string, unknown> {
  let value: Record<string, unknown> = {};

  for (let level = 1; level < depth; level += 1) {
    value = { a: value };
  }

  return value;
}

function withKeys(count: number) {
  return Object.fromEntries(Array.from({ length: count }, (_, index) => [`k${String(index)}`, 1]));
}

describe("parsePreviewData", () => {
  it.each([
    ["", {}],
    ["  ", {}],
    ['{"orderId": "A-17"}', { orderId: "A-17" }],
  ])("given %j, when parsing, then the data is %j", (text, expected) => {
    // WHEN
    const result = parsePreviewData(text);

    // THEN
    expect(result).toMatchObject({ ok: true, value: expected });
  });

  it.each([
    ["{oops", /Not valid JSON/],
    ["[1]", /must be a JSON object/],
    ["null", /must be a JSON object/],
    ['"text"', /must be a JSON object/],
  ])("given %j, when parsing, then it is rejected with %s", (text, message) => {
    // WHEN
    const result = parsePreviewData(text);

    // THEN
    expect(result.ok).toBe(false);
    expect(result.ok ? "" : result.error).toMatch(message);
  });

  it.each([
    [PREVIEW_DATA_LIMITS.maxDepth, true],
    [PREVIEW_DATA_LIMITS.maxDepth + 1, false],
  ])("given data nested %i levels, when parsing, then ok is %s", (depth, ok) => {
    // WHEN
    const result = parsePreviewData(JSON.stringify(nested(depth)));

    // THEN
    expect(result.ok).toBe(ok);
  });

  it("given arrays, when parsing, then their elements count as a level", () => {
    // GIVEN
    const data = { a: [nested(PREVIEW_DATA_LIMITS.maxDepth - 1)] };

    // WHEN
    const result = parsePreviewData(JSON.stringify(data));

    // THEN
    expect(result).toMatchObject({
      ok: false,
      error: expect.stringMatching(/8 levels/) as unknown,
    });
  });

  it.each([
    [PREVIEW_DATA_LIMITS.maxKeys, true],
    [PREVIEW_DATA_LIMITS.maxKeys + 1, false],
  ])("given %i keys, when parsing, then ok is %s", (count, ok) => {
    // WHEN
    const result = parsePreviewData(JSON.stringify(withKeys(count)));

    // THEN
    expect(result.ok).toBe(ok);
  });

  it("given data over 64 KB, when parsing, then it is rejected with its size", () => {
    // GIVEN
    const text = JSON.stringify({ big: "x".repeat(PREVIEW_DATA_LIMITS.maxChars) });

    // WHEN
    const result = parsePreviewData(text);

    // THEN
    expect(result).toMatchObject({ ok: false, error: "The data is larger than 64 KB." });
    expect(result.chars).toBeGreaterThan(PREVIEW_DATA_LIMITS.maxChars);
  });
});

describe("describeDataSize", () => {
  it.each([
    [2, "2 B of 64 KB"],
    [1536, "1.5 KB of 64 KB"],
  ])("given %i characters, when describing, then returns %j", (chars, expected) => {
    // WHEN
    const text = describeDataSize(chars);

    // THEN
    expect(text).toBe(expected);
  });
});

describe("formatPreviewData", () => {
  it("given data, when formatting, then it is indented JSON", () => {
    // WHEN
    const text = formatPreviewData({ a: 1 });

    // THEN
    expect(text).toBe('{\n  "a": 1\n}');
  });
});
