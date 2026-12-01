import { isLayout, PARTIAL_KEY_PATTERN, usageSnippet } from "./partials";

describe("partials", () => {
  it.each([
    ["<div>{{> @partial-block}}</div>", true],
    ["<div>{{~> @partial-block }}</div>", true],
    ["<p>{{> footer}}</p>", false],
  ])("given %j, when checking for a layout, then returns %s", (content, expected) => {
    // WHEN
    const result = isLayout({ content });

    // THEN
    expect(result).toBe(expected);
  });

  it.each([
    ["footer", true],
    ["layouts/main.v2", true],
    ["__proto__", false],
    ["-bad", false],
    ["a b", false],
  ])("given the key %j, when validating, then valid is %s", (key, valid) => {
    // WHEN
    const result = PARTIAL_KEY_PATTERN.test(key);

    // THEN
    expect(result).toBe(valid);
  });

  it("given a layout, when building the usage snippet, then it uses a partial block", () => {
    // WHEN
    const snippet = usageSnippet({ key: "main", content: "{{> @partial-block}}" });

    // THEN
    expect(snippet).toBe("{{#> main}}\n  <p>Your content</p>\n{{/main}}");
    expect(usageSnippet({ key: "footer", content: "" })).toBe("{{> footer}}");
  });
});
