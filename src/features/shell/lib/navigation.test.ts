import { isActivePath } from "./navigation";

describe("isActivePath", () => {
  it.each([
    ["/", "/", true],
    ["/contacts", "/", false],
    ["/contacts", "/contacts", true],
    ["/contacts/123", "/contacts", true],
    ["/contacts-archive", "/contacts", false],
    ["/settings/members", "/settings", true],
  ])(
    "given pathname %s and item %s, when checking, then active is %s",
    (pathname, href, expected) => {
      // WHEN
      const active = isActivePath(pathname, href);

      // THEN
      expect(active).toBe(expected);
    },
  );
});
