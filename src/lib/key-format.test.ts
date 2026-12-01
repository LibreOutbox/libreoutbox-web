import {
  EVENT_NAME,
  isValidKey,
  keyFromName,
  PARTIAL_KEY,
  RESOURCE_KEY,
  sanitizeKey,
  STEP_KEY,
  type KeyFormat,
} from "./key-format";

describe("keyFromName", () => {
  it.each<[string, KeyFormat, string, string]>([
    ["RESOURCE_KEY", RESOURCE_KEY, "Welcome Email!", "welcome-email"],
    ["RESOURCE_KEY", RESOURCE_KEY, "  Über  Newsletter ", "uber-newsletter"],
    ["RESOURCE_KEY", RESOURCE_KEY, "Order v2.1 (EU)", "order-v2.1-eu"],
    ["RESOURCE_KEY", RESOURCE_KEY, "!!!", ""],
    ["EVENT_NAME", EVENT_NAME, "Order Completed", "order_completed"],
    ["PARTIAL_KEY", PARTIAL_KEY, "Main footer", "main-footer"],
    ["STEP_KEY", STEP_KEY, "Send Welcome", "send_welcome"],
  ])("given %s and the name %j, when deriving, then the key is %j", (_, format, name, key) => {
    // WHEN
    const result = keyFromName(name, format);

    // THEN
    expect(result).toBe(key);
    expect(result === "" || isValidKey(result, format)).toBe(true);
  });

  it("given a very long name, when deriving, then the key is capped without a trailing separator", () => {
    // GIVEN
    const name = `${"a".repeat(99)} b`;

    // WHEN
    const result = keyFromName(name, RESOURCE_KEY);

    // THEN
    expect(result).toBe("a".repeat(99));
  });
});

describe("sanitizeKey", () => {
  it.each<[string, KeyFormat, string, string]>([
    ["RESOURCE_KEY", RESOURCE_KEY, "Order ", "order-"],
    ["RESOURCE_KEY", RESOURCE_KEY, "-.order", "order"],
    ["RESOURCE_KEY", RESOURCE_KEY, "a".repeat(120), "a".repeat(100)],
    ["EVENT_NAME", EVENT_NAME, "user signed up", "user_signed_up"],
    ["EVENT_NAME", EVENT_NAME, "Plan.Upgraded", "Plan.Upgraded"],
    ["PARTIAL_KEY", PARTIAL_KEY, "layouts/Main", "layouts/Main"],
    ["PARTIAL_KEY", PARTIAL_KEY, "/footer", "footer"],
    ["STEP_KEY", STEP_KEY, "Wait 2 days", "wait_2_days"],
  ])(
    "given %s and the input %j, when typing, then the value becomes %j",
    (_, format, input, value) => {
      // WHEN
      const result = sanitizeKey(input, format);

      // THEN
      expect(result).toBe(value);
    },
  );
});

describe("isValidKey", () => {
  it.each<[string, KeyFormat, string, boolean]>([
    ["RESOURCE_KEY", RESOURCE_KEY, "welcome", true],
    ["RESOURCE_KEY", RESOURCE_KEY, "Welcome", false],
    ["EVENT_NAME", EVENT_NAME, "order.completed", true],
    ["EVENT_NAME", EVENT_NAME, "a".repeat(101), false],
    ["PARTIAL_KEY", PARTIAL_KEY, "constructor", false],
    ["STEP_KEY", STEP_KEY, "Delay", false],
    ["STEP_KEY", STEP_KEY, "2nd_email", true],
  ])("given %s and %j, when validating, then valid is %s", (_, format, value, valid) => {
    // WHEN
    const result = isValidKey(value, format);

    // THEN
    expect(result).toBe(valid);
  });
});
