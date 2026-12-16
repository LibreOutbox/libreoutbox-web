import {
  AUTOMATED_OPEN_DESCRIPTION,
  describeErrorCode,
  EVENT_DESCRIPTIONS,
  eventDescription,
} from "./message-codes";

describe("describeErrorCode", () => {
  it.each([
    ["RENDER_MISSING_VARIABLE", true],
    ["TEMPLATE_INVALID", true],
    ["RENDER_SOMETHING_NEW", true],
    ["HARD_BOUNCE", false],
    ["PROVIDER_REJECTED", false],
    ["RENDERER_UNAVAILABLE", false],
  ])("given %s, when describing, then renderError is %s", (code, renderError) => {
    // WHEN
    const info = describeErrorCode(code);

    // THEN
    expect(Boolean(info.renderError)).toBe(renderError);
  });

  it("given an unknown code, when describing, then the code is the title", () => {
    // WHEN
    const info = describeErrorCode("SMTP_REJECTED");

    // THEN
    expect(info.title).toBe("SMTP_REJECTED");
  });

  it("given a rejection after acceptance, when describing, then the hint does not point to delivery attempts", () => {
    // WHEN
    const info = describeErrorCode("PROVIDER_REJECTED");

    // THEN
    expect(info.title).toBe("Rejected after acceptance");
    expect(info.hint).not.toMatch(/delivery attempts/);
  });
});

describe("eventDescription", () => {
  it.each([
    ["OPENED", true, AUTOMATED_OPEN_DESCRIPTION],
    ["OPENED", false, EVENT_DESCRIPTIONS.OPENED],
    ["CLICKED", true, EVENT_DESCRIPTIONS.CLICKED],
  ] as const)(
    "given a %s event with automated %s, when describing it, then the matching description is used",
    (type, automated, expected) => {
      // WHEN
      const description = eventDescription({ type, automated });

      // THEN
      expect(description).toBe(expected);
    },
  );
});
