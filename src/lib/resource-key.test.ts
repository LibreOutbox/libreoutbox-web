import { resourceKeySchema, suggestKey } from "./resource-key";

describe("resourceKeySchema", () => {
  it.each([
    ["welcome", true],
    ["order.receipt_v2-1", true],
    ["Welcome", false],
    ["-welcome", false],
    ["", false],
    ["a".repeat(100), true],
    ["a".repeat(101), false],
  ])("given %j, when validating, then valid is %s", (key, valid) => {
    // WHEN
    const result = resourceKeySchema.safeParse(key);

    // THEN
    expect(result.success).toBe(valid);
  });
});

describe("suggestKey", () => {
  it.each([
    ["Welcome Email!", "welcome-email"],
    ["  Order receipt ", "order-receipt"],
    ["Über Newsletter", "uber-newsletter"],
  ])("given %j, when suggesting, then returns %j", (name, key) => {
    // WHEN
    const result = suggestKey(name);

    // THEN
    expect(result).toBe(key);
  });
});
