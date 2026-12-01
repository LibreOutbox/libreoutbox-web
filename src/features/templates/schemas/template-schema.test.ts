import { newTemplateSchema, starterTemplate } from "./template-schema";

describe("template schemas", () => {
  it.each([
    ["welcome", true],
    ["order.receipt-v2_final", true],
    ["Welcome", false],
    ["-leading", false],
    ["has space", false],
    ["", false],
  ])("given the key %j, when validating, then valid is %s", (key, valid) => {
    // WHEN
    const result = newTemplateSchema.safeParse({ key, name: "x", category: "TRANSACTIONAL" });

    // THEN
    expect(result.success).toBe(valid);
  });

  it.each([
    ["MARKETING", true],
    ["TRANSACTIONAL", false],
  ] as const)(
    "given a %s template, when starting it, then the unsubscribe link is included: %s",
    (category, included) => {
      // WHEN
      const input = starterTemplate({ key: "k", name: "News", category });

      // THEN
      expect(input.html.includes("{{unsubscribeUrl}}")).toBe(included);
      expect(input.subject).toBe("News");
    },
  );
});
