import { isPredicate } from "./parse";

describe("isPredicate", () => {
  it.each([
    [{}, true],
    [{ path: "contact.email", op: "exists" }, true],
    [{ path: "contact.attributes.plan", op: "eq", value: "pro" }, true],
    [{ all: [{ path: "contact.email", op: "exists" }, { not: {} }] }, true],
    [{ any: [] }, true],
    [{ path: "contact.email", op: "matches" }, false],
    [{ all: [{ op: "eq" }] }, false],
    [{ all: [], any: [] }, false],
    [{ path: "contact.email", op: "eq", extra: 1 }, false],
    [null, false],
    [[], false],
  ])("given %j, when checking, then returns %s", (value, expected) => {
    // WHEN
    const result = isPredicate(value);

    // THEN
    expect(result).toBe(expected);
  });
});
