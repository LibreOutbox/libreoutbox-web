import { EditorValueSync, minimalChange, offsetOf } from "./value-sync";

describe("EditorValueSync", () => {
  it("given the user typed faster than React rendered, when a stale echo arrives, then it is not written back", () => {
    // GIVEN
    const sync = new EditorValueSync();
    sync.recordEmitted('{"a"');
    sync.recordEmitted('{"a":');
    sync.recordEmitted('{"a": 1');

    // WHEN
    const applyStale = sync.shouldApply('{"a"', '{"a": 1');
    const applyCurrent = sync.shouldApply('{"a": 1', '{"a": 1');

    // THEN
    expect(applyStale).toBe(false);
    expect(applyCurrent).toBe(false);
  });

  it("given an external value, when it differs from the document, then it is applied", () => {
    // GIVEN
    const sync = new EditorValueSync();
    sync.recordEmitted("draft");

    // WHEN
    const apply = sync.shouldApply("reset from server", "draft");

    // THEN
    expect(apply).toBe(true);
  });

  it("given an external value equal to the document, when checking, then nothing is applied", () => {
    // WHEN
    const apply = new EditorValueSync().shouldApply("same", "same");

    // THEN
    expect(apply).toBe(false);
  });

  it("given an in-sync state, when an old text is set again from outside, then it is applied", () => {
    // GIVEN
    const sync = new EditorValueSync();
    sync.recordEmitted("v1");
    sync.recordEmitted("v2");
    sync.shouldApply("v2", "v2");

    // WHEN
    const apply = sync.shouldApply("v1", "v2");

    // THEN
    expect(apply).toBe(true);
  });

  it("given many emissions, when the limit is exceeded, then the oldest are forgotten", () => {
    // GIVEN
    const sync = new EditorValueSync(2);
    sync.recordEmitted("a");
    sync.recordEmitted("ab");
    sync.recordEmitted("abc");

    // WHEN
    const apply = sync.shouldApply("a", "abc");

    // THEN
    expect(apply).toBe(true);
  });
});

describe("minimalChange", () => {
  it.each([
    ["hello world", "hello brave world", { from: 6, to: 6, insert: "brave " }],
    ["abc", "abc", { from: 3, to: 3, insert: "" }],
    ["abcdef", "abef", { from: 2, to: 4, insert: "" }],
    ["", "new", { from: 0, to: 0, insert: "new" }],
    ["aaa", "aa", { from: 2, to: 3, insert: "" }],
  ])("given %j and %j, when diffing, then returns %j", (current, next, expected) => {
    // WHEN
    const change = minimalChange(current, next);

    // THEN
    expect(change).toEqual(expected);
  });
});

describe("offsetOf", () => {
  it.each([
    [1, 1, 0],
    [2, 1, 4],
    [2, 3, 6],
    [9, 1, 8],
    [1, 99, 3],
  ])("given line %i column %i, when converting, then the offset is %i", (line, column, offset) => {
    // WHEN
    const result = offsetOf("abc\ndef\nghi", line, column);

    // THEN
    expect(result).toBe(offset);
  });
});
