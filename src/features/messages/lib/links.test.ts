import { isOpenableUrl, linkHost } from "./links";

describe("isOpenableUrl", () => {
  it.each([
    ["https://example.com/a?b=c", true],
    ["http://example.com", true],
    ["javascript:alert(1)", false],
    ["JAVASCRIPT:alert(1)", false],
    ["data:text/html,<p>x</p>", false],
    ["mailto:ada@example.com", false],
    ["/relative/path", false],
    ["not a url", false],
  ])("given %s, when checking, then openable is %s", (url, expected) => {
    // WHEN
    const result = isOpenableUrl(url);

    // THEN
    expect(result).toBe(expected);
  });
});

describe("linkHost", () => {
  it.each([
    ["https://shop.example.com/cart?x=1", "shop.example.com"],
    ["not a url", "not a url"],
    ["mailto:ada@example.com", "mailto:ada@example.com"],
  ])("given %s, when labelling, then returns %s", (url, expected) => {
    // WHEN
    const result = linkHost(url);

    // THEN
    expect(result).toBe(expected);
  });
});
