import { DOCS_URL_META_NAME, resetClientRuntimeEnvForTests } from "@/config/runtime-env";

import { docsUrl, joinDocsUrl } from "./docs";

describe("joinDocsUrl", () => {
  it.each([
    [
      "https://docs.example.com",
      "reference/template-helpers/",
      "https://docs.example.com/reference/template-helpers/",
    ],
    [
      "https://docs.example.com/",
      "/concepts/templates/",
      "https://docs.example.com/concepts/templates/",
    ],
    ["https://example.com/docs", "", "https://example.com/docs/"],
    [undefined, "concepts/templates/", null],
    ["", "concepts/templates/", null],
  ])("given the base %j and the path %j, when joining, then returns %j", (base, path, expected) => {
    // WHEN
    const url = joinDocsUrl(base, path);

    // THEN
    expect(url).toBe(expected);
  });
});

describe("docsUrl", () => {
  afterEach(() => {
    document.head.innerHTML = "";
  });

  it("given no configured documentation URL, when building a link, then there is none", () => {
    // WHEN
    const url = docsUrl("concepts/templates/");

    // THEN
    expect(url).toBeNull();
  });

  it("given the runtime documentation URL, when building a link, then it points into it", () => {
    // GIVEN
    resetClientRuntimeEnvForTests();
    document.head.innerHTML = `<meta name="${DOCS_URL_META_NAME}" content="https://docs.example.com">`;

    // WHEN
    const url = docsUrl("reference/template-helpers/");

    // THEN
    expect(url).toBe("https://docs.example.com/reference/template-helpers/");
  });
});
