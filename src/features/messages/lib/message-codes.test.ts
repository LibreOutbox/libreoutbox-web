import { describeErrorCode } from "./message-codes";

describe("describeErrorCode", () => {
  it.each([
    ["RENDER_MISSING_VARIABLE", true],
    ["TEMPLATE_INVALID", true],
    ["RENDER_SOMETHING_NEW", true],
    ["HARD_BOUNCE", false],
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
});
