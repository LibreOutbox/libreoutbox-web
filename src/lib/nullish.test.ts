import { isNullish } from "./nullish";

describe("isNullish", () => {
  it.each([
    [null, true],
    [undefined, true],
    [0, false],
    ["", false],
    [false, false],
    [{}, false],
  ])("given %j, when checking, then it returns %s", (value, expected) => {
    // WHEN
    const result = isNullish(value);

    // THEN
    expect(result).toBe(expected);
  });
});
