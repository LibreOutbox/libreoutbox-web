import {
  buildLoginHref,
  currentLocationReturnTo,
  resolveReturnTo,
  sanitizeReturnTo,
} from "./return-to";

describe("sanitizeReturnTo", () => {
  it.each([
    ["/contacts", "/contacts"],
    ["/contacts?page=2&search=ada", "/contacts?page=2&search=ada"],
    ["/sequences/abc#steps", "/sequences/abc#steps"],
    ["/a/../settings", "/settings"],
  ])("given the safe path %j, when sanitising, then returns %j", (input, expected) => {
    // WHEN
    const result = sanitizeReturnTo(input);

    // THEN
    expect(result).toBe(expected);
  });

  it.each([
    [null],
    [undefined],
    [""],
    ["contacts"],
    ["https://evil.example/phish"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["javascript:alert(1)"],
    ["/\nset-cookie"],
    ["/login"],
    ["/login?returnTo=/x"],
    ["/setup"],
    ["/signup"],
  ])("given the unsafe value %j, when sanitising, then returns null", (input) => {
    // WHEN
    const result = sanitizeReturnTo(input);

    // THEN
    expect(result).toBeNull();
  });
});

describe("resolveReturnTo", () => {
  it.each([
    ["/templates", "/templates"],
    ["https://evil.example", "/"],
    [null, "/"],
  ])("given %j, when resolving, then returns %j", (input, expected) => {
    // WHEN
    const result = resolveReturnTo(input);

    // THEN
    expect(result).toBe(expected);
  });
});

describe("buildLoginHref", () => {
  it.each([
    ["/contacts?page=2", "/login?returnTo=%2Fcontacts%3Fpage%3D2"],
    ["/", "/login"],
    ["//evil.example", "/login"],
    [null, "/login"],
  ])("given %j, when building the login link, then returns %j", (input, expected) => {
    // WHEN
    const href = buildLoginHref(input);

    // THEN
    expect(href).toBe(expected);
  });

  it.each([
    [
      "/invitations/accept?token=t",
      "/login?returnTo=%2Finvitations%2Faccept%3Ftoken%3Dt&email=ada%40example.com",
    ],
    [null, "/login?email=ada%40example.com"],
  ])(
    "given %j and an email, when building the login link, then the email is prefilled",
    (input, expected) => {
      // WHEN
      const href = buildLoginHref(input, "ada@example.com");

      // THEN
      expect(href).toBe(expected);
    },
  );
});

describe("currentLocationReturnTo", () => {
  it("given the browser location, when reading it, then path, query and hash are kept", () => {
    // GIVEN
    window.history.pushState({}, "", "/campaigns?status=DRAFT#top");

    // WHEN
    const result = currentLocationReturnTo();

    // THEN
    expect(result).toBe("/campaigns?status=DRAFT#top");
  });
});
