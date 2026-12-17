import {
  API_URL_META_NAME,
  DOCS_URL_META_NAME,
  getClientRuntimeEnv,
  MCP_URL_META_NAME,
  readServerRuntimeEnv,
  resetClientRuntimeEnvForTests,
  toOrigin,
} from "./runtime-env";

describe("readServerRuntimeEnv", () => {
  it("given the runtime variable, when reading, then it wins over the build-time fallback and drops trailing slashes", () => {
    // GIVEN
    const source = {
      LIBREOUTBOX_API_URL: "https://api.example.com/",
      NEXT_PUBLIC_LIBREOUTBOX_API_URL: "http://localhost:8080",
    };

    // WHEN
    const env = readServerRuntimeEnv(source);

    // THEN
    expect(env.apiUrl).toBe("https://api.example.com");
  });

  it.each([
    ["http://localhost:8080/api", "http://localhost:8080"],
    ["http://localhost:8080/api/", "http://localhost:8080"],
    ["https://example.com/libreoutbox", "https://example.com/libreoutbox"],
    ["https://example.com/libreoutbox/api", "https://example.com/libreoutbox"],
  ])(
    "given the API URL %j, when reading, then the base URL is %j because API paths start with /api",
    (value, expected) => {
      // WHEN
      const env = readServerRuntimeEnv({ LIBREOUTBOX_API_URL: value });

      // THEN
      expect(env.apiUrl).toBe(expected);
    },
  );

  it("given only the build-time variable, when reading, then it is used", () => {
    // WHEN
    const env = readServerRuntimeEnv({ NEXT_PUBLIC_LIBREOUTBOX_API_URL: "http://localhost:8080" });

    // THEN
    expect(env.apiUrl).toBe("http://localhost:8080");
  });

  it.each([[undefined], [""], ["not a url"], ["ftp://files.example.com"], ["javascript:alert(1)"]])(
    "given %j, when reading, then it throws a configuration error",
    (value) => {
      // WHEN
      const read = () => readServerRuntimeEnv({ LIBREOUTBOX_API_URL: value });

      // THEN
      expect(read).toThrow(/LIBREOUTBOX_API_URL/);
    },
  );
});

describe("readServerRuntimeEnv documentation URL", () => {
  const api = { LIBREOUTBOX_API_URL: "https://api.example.com" };

  it.each([
    [undefined, undefined],
    ["", undefined],
    ["   ", undefined],
    ["https://docs.example.com/", "https://docs.example.com"],
    ["https://example.com/docs", "https://example.com/docs"],
  ])("given LIBREOUTBOX_DOCS_URL %j, when reading, then docsUrl is %j", (value, expected) => {
    // WHEN
    const env = readServerRuntimeEnv({ ...api, LIBREOUTBOX_DOCS_URL: value });

    // THEN
    expect(env.docsUrl).toBe(expected);
  });

  it.each([["not a url"], ["javascript:alert(1)"], ["ftp://docs.example.com"]])(
    "given the invalid documentation URL %j, when reading, then it throws a configuration error",
    (value) => {
      // WHEN
      const read = () => readServerRuntimeEnv({ ...api, LIBREOUTBOX_DOCS_URL: value });

      // THEN
      expect(read).toThrow(/LIBREOUTBOX_DOCS_URL/);
    },
  );
});

describe("readServerRuntimeEnv MCP URL", () => {
  const api = { LIBREOUTBOX_API_URL: "https://api.example.com" };

  it.each([
    [undefined, undefined],
    ["", undefined],
    ["https://mcp.example.com/", "https://mcp.example.com"],
    ["https://example.com/tools/mcp", "https://example.com/tools/mcp"],
  ])("given LIBREOUTBOX_MCP_URL %j, when reading, then mcpUrl is %j", (value, expected) => {
    // WHEN
    const env = readServerRuntimeEnv({ ...api, LIBREOUTBOX_MCP_URL: value });

    // THEN
    expect(env.mcpUrl).toBe(expected);
  });

  it.each([["not a url"], ["javascript:alert(1)"]])(
    "given the invalid MCP URL %j, when reading, then it throws a configuration error",
    (value) => {
      // WHEN
      const read = () => readServerRuntimeEnv({ ...api, LIBREOUTBOX_MCP_URL: value });

      // THEN
      expect(read).toThrow(/LIBREOUTBOX_MCP_URL/);
    },
  );
});

describe("getClientRuntimeEnv", () => {
  afterEach(() => {
    document.head.innerHTML = "";
  });

  it("given the layout meta tag, when reading in the browser, then the runtime value is used", () => {
    // GIVEN
    document.head.innerHTML = `<meta name="${API_URL_META_NAME}" content="https://api.runtime.example">`;

    // WHEN
    const env = getClientRuntimeEnv();

    // THEN
    expect(env.apiUrl).toBe("https://api.runtime.example");
  });

  it("given the documentation meta tag, when reading in the browser, then docsUrl is set", () => {
    // GIVEN
    document.head.innerHTML = `<meta name="${DOCS_URL_META_NAME}" content="https://docs.example.com">`;

    // WHEN
    const env = getClientRuntimeEnv();

    // THEN
    expect(env.docsUrl).toBe("https://docs.example.com");
  });

  it("given the MCP URL meta tag, when reading in the browser, then mcpUrl is set", () => {
    // GIVEN
    document.head.innerHTML = `<meta name="${MCP_URL_META_NAME}" content="https://mcp.example.com">`;

    // WHEN
    const env = getClientRuntimeEnv();

    // THEN
    expect(env.mcpUrl).toBe("https://mcp.example.com");
  });

  it("given an invalid build-time documentation URL, when reading, then only the links are hidden", () => {
    // GIVEN
    vi.stubEnv("NEXT_PUBLIC_LIBREOUTBOX_DOCS_URL", "nope");

    // WHEN
    const env = getClientRuntimeEnv();

    // THEN
    expect(env.docsUrl).toBeUndefined();
    expect(env.apiUrl).toBe("http://api.libreoutbox.test");
  });

  it("given no meta tag, when reading, then the build-time variable is used and cached", () => {
    // GIVEN
    const first = getClientRuntimeEnv();
    document.head.innerHTML = `<meta name="${API_URL_META_NAME}" content="https://late.example">`;

    // WHEN
    const second = getClientRuntimeEnv();

    // THEN
    expect(first.apiUrl).toBe("http://api.libreoutbox.test");
    expect(second).toBe(first);
  });

  it("given an invalid configuration, when reading, then it throws", () => {
    // GIVEN
    resetClientRuntimeEnvForTests();
    vi.stubEnv("NEXT_PUBLIC_LIBREOUTBOX_API_URL", "nope");

    // WHEN
    const read = () => getClientRuntimeEnv();

    // THEN
    expect(read).toThrow("not configured");
  });
});

describe("toOrigin", () => {
  it.each([
    ["https://api.example.com/v1/x", "https://api.example.com"],
    ["http://localhost:8080", "http://localhost:8080"],
    ["garbage", null],
    [undefined, null],
  ])("given %j, when extracting the origin, then returns %j", (input, expected) => {
    // WHEN
    const origin = toOrigin(input);

    // THEN
    expect(origin).toBe(expected);
  });
});
