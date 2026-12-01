import { buildPreviewDocument } from "./email-preview";

function parse(document: string) {
  return new DOMParser().parseFromString(document, "text/html");
}

describe("buildPreviewDocument", () => {
  it("given email HTML, when wrapping, then a no-script CSP and no-referrer come first in the head", () => {
    // WHEN
    const document = parse(buildPreviewDocument("<h1>Hi</h1>"));

    // THEN
    const [charset, csp, referrer] = Array.from(document.head.children);
    expect(charset?.getAttribute("charset")).toBe("utf-8");
    expect(csp?.getAttribute("content")).toBe(
      "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; font-src https: data:; form-action 'none'",
    );
    expect(referrer?.getAttribute("content")).toBe("no-referrer");
    expect(document.body.innerHTML).toBe("<h1>Hi</h1>");
  });

  it("given a full email document, when wrapping, then its head styles are kept", () => {
    // WHEN
    const document = parse(
      buildPreviewDocument(
        "<html><head><style>p{color:red}</style></head><body><p>Hi</p></body></html>",
      ),
    );

    // THEN
    expect(document.head.querySelector("style")?.textContent).toBe("p{color:red}");
    expect(document.body.innerHTML).toBe("<p>Hi</p>");
  });

  it.each([
    ['<a href="https://example.com/reset?token=1">Reset</a>', "a"],
    ['<a href="https://example.com" target="_self">Self</a>', "a"],
    ['<a href="https://example.com" target="_top">Top</a>', "a"],
    ['<map><area href="https://example.com"></map>', "area"],
    ['<svg><a href="https://example.com"><text>x</text></a></svg>', "a"],
    ['<svg><a xlink:href="https://example.com"><text>x</text></a></svg>', "a"],
  ])("given the link %s, when wrapping, then it cannot navigate", (html, selector) => {
    // WHEN
    const document = parse(buildPreviewDocument(html));

    // THEN
    const link = document.querySelector(selector);
    expect(link).not.toBeNull();
    expect(link?.getAttributeNames()).toEqual([]);
  });

  it("given refresh, base, prefetch and form hints, when wrapping, then they are removed", () => {
    // GIVEN
    const html = `<html><head><meta http-equiv="refresh" content="0;url=https://example.com/login?token=1"><base href="https://example.com/"><link rel="prefetch" href="https://example.com/a"></head><body><form action="https://example.com/f"><button formaction="https://example.com/b">Go</button></form></body></html>`;

    // WHEN
    const document = parse(buildPreviewDocument(html));

    // THEN
    expect(document.querySelectorAll("meta[http-equiv]")).toHaveLength(1);
    expect(document.querySelector('meta[http-equiv="refresh"]')).toBeNull();
    expect(document.querySelector("base")).toBeNull();
    expect(document.querySelector("link")).toBeNull();
    expect(document.querySelector("form")?.hasAttribute("action")).toBe(false);
    expect(document.querySelector("button")?.hasAttribute("formaction")).toBe(false);
  });

  it("given no HTML parser (server rendering), when wrapping, then an empty safe document is returned", () => {
    // GIVEN
    vi.stubGlobal("DOMParser", undefined);

    // WHEN
    const document = buildPreviewDocument('<a href="https://example.com">x</a>');

    // THEN
    expect(document).not.toContain("example.com");
    expect(document).toContain("Content-Security-Policy");
  });

  it("given the dark option, when wrapping, then the email may use a dark colour scheme", () => {
    // WHEN
    const html = buildPreviewDocument(
      '<html><head><meta name="color-scheme" content="light"></head><body>x</body></html>',
      { dark: true },
    );

    // THEN
    const document = new DOMParser().parseFromString(html, "text/html");
    const schemes = [...document.querySelectorAll('meta[name="color-scheme"]')];
    expect(schemes.map((meta) => meta.getAttribute("content"))).toEqual(["light dark"]);
  });
});
