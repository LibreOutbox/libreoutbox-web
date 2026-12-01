import { buildCampaign } from "@/testing/fixtures";

import {
  campaignFormSchema,
  createLaunchSchema,
  parseRecipients,
  testRecipientsSchema,
  toCampaignFormValues,
  toCampaignInput,
} from "./campaign-schema";

const valid = {
  name: "Nov",
  templateId: "t1",
  audienceId: "a1",
  providerId: "",
  data: "",
  maxSendsPerMinute: 60,
  maxHardBouncePercent: "",
  maxComplaintPercent: "",
  minimumSubmitted: "",
};

describe("campaignFormSchema", () => {
  it("given valid values, when converting to input, then an empty provider is omitted and empty data becomes {}", () => {
    // WHEN
    const input = toCampaignInput(campaignFormSchema.parse(valid));

    // THEN
    expect(input).toEqual({
      name: "Nov",
      templateId: "t1",
      audienceId: "a1",
      data: {},
      maxSendsPerMinute: 60,
    });
  });

  it("given guardrails in percent, when converting, then ratios are sent", () => {
    // WHEN
    const input = toCampaignInput(
      campaignFormSchema.parse({
        ...valid,
        maxHardBouncePercent: "5",
        maxComplaintPercent: "0.3",
        minimumSubmitted: "100",
      }),
    );

    // THEN
    expect(input.guardrails).toEqual({
      maxHardBounceRate: 0.05,
      maxComplaintRate: 0.003,
      minimumSubmitted: 100,
    });
  });

  it.each([
    [{ maxHardBouncePercent: "101" }, "maxHardBouncePercent", "percentage from 0 to 100"],
    [{ minimumSubmitted: "0" }, "minimumSubmitted", "whole number from 1"],
    [{ templateId: "" }, "templateId", "Choose a marketing template."],
    [{ audienceId: "" }, "audienceId", "Choose an audience."],
    [{ data: "[1,2]" }, "data", "Enter a JSON object"],
    [{ data: "{bad" }, "data", "Enter a JSON object"],
    [{ maxSendsPerMinute: 0 }, "maxSendsPerMinute", "At least 1 per minute."],
    [{ maxSendsPerMinute: 100_001 }, "maxSendsPerMinute", "At most 100,000 per minute."],
    [{ maxSendsPerMinute: 1.5 }, "maxSendsPerMinute", "Use a whole number."],
    [{ maxSendsPerMinute: Number.NaN }, "maxSendsPerMinute", "Enter a number."],
  ])("given %j, when validating, then %s reports an error", (override, field, message) => {
    // WHEN
    const result = campaignFormSchema.safeParse({ ...valid, ...override });

    // THEN
    expect(result.error?.issues.find((issue) => issue.path[0] === field)?.message).toContain(
      message,
    );
  });

  it("given a campaign with data, when building form values, then data is pretty JSON", () => {
    // WHEN
    const values = toCampaignFormValues(buildCampaign({ data: { coupon: "X" } }));

    // THEN
    expect(values.data).toBe('{\n  "coupon": "X"\n}');
    expect(values.providerId).toBe("");
  });
});

describe("test recipients", () => {
  it("given mixed separators, when parsing, then addresses are split", () => {
    // WHEN
    const emails = parseRecipients("a@x.io, b@x.io\nc@x.io;d@x.io");

    // THEN
    expect(emails).toEqual(["a@x.io", "b@x.io", "c@x.io", "d@x.io"]);
  });

  it.each([
    ["", "Enter at least one address."],
    [Array.from({ length: 11 }, (_, index) => `u${index}@x.io`).join(","), "at most 10"],
    ["ok@x.io, nope", "Not a valid address: nope"],
  ])("given %j, when validating, then the error mentions %j", (emails, message) => {
    // WHEN
    const result = testRecipientsSchema.safeParse({ emails });

    // THEN
    expect(result.error?.issues[0]?.message).toContain(message);
  });

  it("given ten addresses, when validating, then they are accepted", () => {
    // WHEN
    const result = testRecipientsSchema.safeParse({
      emails: Array.from({ length: 10 }, (_, index) => `u${index}@x.io`).join(" "),
    });

    // THEN
    expect(result.success).toBe(true);
  });
});

describe("createLaunchSchema", () => {
  const schema = createLaunchSchema(1250);

  it.each([
    ["1250", true],
    ["1,250", true],
    [" 1250 ", true],
    ["1249", false],
    ["", false],
  ])("given the typed count %j, when validating, then valid is %s", (confirmCount, expected) => {
    // WHEN
    const result = schema.safeParse({ confirmCount, schedule: "now", scheduledAt: "" });

    // THEN
    expect(result.success).toBe(expected);
  });

  it.each([
    ["", "Choose a date and time."],
    ["2000-01-01T10:00", "Choose a time in the future."],
  ])("given a schedule of %j, when validating, then it is rejected", (scheduledAt, message) => {
    // WHEN
    const result = schema.safeParse({ confirmCount: "1250", schedule: "later", scheduledAt });

    // THEN
    expect(result.error?.issues).toContainEqual(
      expect.objectContaining({ path: ["scheduledAt"], message }),
    );
  });
});
