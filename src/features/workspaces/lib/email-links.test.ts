import {
  buildEmailLinkExample,
  changedEmailLinks,
  checkEmailLinkTemplate,
  effectiveEmailLinkTemplate,
  emailLinkErrorMessage,
  emailLinkFieldOf,
  emailLinkPlaceholderStates,
  fallbackEmailLinkTemplate,
  introducedUnsubscribeAttributes,
  isLoopbackHost,
  toEmailLinkValues,
  type EmailLinkField,
  type EmailLinkValues,
} from "./email-links";

const DEFAULTS = {
  oneClickUnsubscribeUrl: "https://api.example.com/api/u/{token}",
  unsubscribeUrl: "https://api.example.com/api/u/{token}",
  openTrackingUrl: "https://api.example.com/api/t/o/{token}",
  clickTrackingUrl: "https://api.example.com/api/t/c/{token}/{index}",
  providerFeedbackUrl: "https://api.example.com/api/v1/provider-feedback/{token}",
};

const EMPTY: EmailLinkValues = {
  oneClickUnsubscribeUrl: "",
  unsubscribeUrl: "",
  openTrackingUrl: "",
  clickTrackingUrl: "",
  providerFeedbackUrl: "",
};

describe("checkEmailLinkTemplate", () => {
  it.each<[EmailLinkField, string]>([
    ["oneClickUnsubscribeUrl", "https://links.example.com/u/{token}"],
    ["oneClickUnsubscribeUrl", "https://links.example.com/u/{contact.attributes.key-1}"],
    ["unsubscribeUrl", "https://links.example.com/u?k={contact.attributes.key_2}"],
    ["unsubscribeUrl", "https://links.example.com/unsubscribe?token={token}"],
    ["unsubscribeUrl", "https://example.org/u/{contact.attributes.key}?ref={message.id}"],
    ["oneClickUnsubscribeUrl", "https://example.org/{message.id}/u/{token}"],
    ["oneClickUnsubscribeUrl", "https://example.org/{message.id}/{contact.attributes.key}/{token}"],
    [
      "unsubscribeUrl",
      "https://app.example.org/email/preferences/{contact.attributes.emailPreferencesToken}/unsubscribe?emailReference={token}",
    ],
    ["oneClickUnsubscribeUrl", "https://links.example.com/u/{token}?k={contact.attributes.key}"],
    ["openTrackingUrl", "https://links.example.com:8443/o/{token}.gif"],
    ["clickTrackingUrl", "https://links.example.com/c/{token}/{index}"],
    ["clickTrackingUrl", "https://links.example.com/c?i={index}&t={token}"],
    ["providerFeedbackUrl", "https://app.example.com/email/api/v1/provider-feedback/{token}"],
    ["openTrackingUrl", "http://localhost:8080/api/t/o/{token}"],
    ["openTrackingUrl", "http://127.0.0.1/o/{token}"],
    ["openTrackingUrl", "http://[::1]:8080/o/{token}"],
    ["openTrackingUrl", "http://mail.localhost/o/{token}"],
  ])("given the %s template %j, when checking, then it is valid", (field, template) => {
    // WHEN
    const problem = checkEmailLinkTemplate(field, template);

    // THEN
    expect(problem).toBeNull();
  });

  it.each<[EmailLinkField, string, string]>([
    ["openTrackingUrl", `https://links.example.com/o/{token}/${"a".repeat(470)}`, "LENGTH"],
    ["openTrackingUrl", "https://links.example.com/o/ {token}", "INVALID"],
    ["openTrackingUrl", "https://links.example.com/ö/{token}", "INVALID"],
    ["openTrackingUrl", "links.example.com/o/{token}", "INVALID"],
    ["openTrackingUrl", "/o/{token}", "INVALID"],
    [
      "unsubscribeUrl",
      "https://example.com/{contact.attributes.key}/{contact.attributes.other}",
      "PLACEHOLDER_DUPLICATE",
    ],
    [
      "unsubscribeUrl",
      "https://example.com/{contact.attributes.key}/{contact.attributes.key}",
      "PLACEHOLDER_DUPLICATE",
    ],
    [
      "unsubscribeUrl",
      "https://example.com/{contact.attributes.key}/{token}/{token}",
      "PLACEHOLDER_DUPLICATE",
    ],
    [
      "unsubscribeUrl",
      "https://example.com/{contact.attributes.key}?i={index}",
      "PLACEHOLDER_UNKNOWN",
    ],
    ["unsubscribeUrl", "https://example.com/{contact.attributes.}", "PLACEHOLDER_UNKNOWN"],
    [
      "unsubscribeUrl",
      `https://example.com/{contact.attributes.${"k".repeat(65)}}`,
      "PLACEHOLDER_UNKNOWN",
    ],
    ["unsubscribeUrl", "https://example.com/{contact.attributes.key}#{token}", "INVALID"],
    ["unsubscribeUrl", "https://example.com/u", "PLACEHOLDER_MISSING"],
    ["unsubscribeUrl", "https://example.org/{message.id}", "PLACEHOLDER_MISSING"],
    [
      "oneClickUnsubscribeUrl",
      "https://example.org/u/{token}/{message.id}/{message.id}",
      "PLACEHOLDER_DUPLICATE",
    ],
    ["unsubscribeUrl", "https://{message.id}.example.org/u/{token}", "PLACEHOLDER_IN_HOST"],
    ["unsubscribeUrl", "https://example.org/{tok{message.id}en}", "PLACEHOLDER_UNKNOWN"],
    ["openTrackingUrl", "https://example.org/u/{token}/{message.id}", "PLACEHOLDER_UNKNOWN"],
    ["clickTrackingUrl", "https://example.org/{token}/{index}/{message.id}", "PLACEHOLDER_UNKNOWN"],
    ["providerFeedbackUrl", "https://example.org/u/{token}/{message.id}", "PLACEHOLDER_UNKNOWN"],
    [
      "clickTrackingUrl",
      "https://example.com/x/{token}/{index}?k={contact.attributes.key}",
      "PLACEHOLDER_UNKNOWN",
    ],
    [
      "oneClickUnsubscribeUrl",
      "https://{contact.attributes.key}.example.com/u",
      "PLACEHOLDER_IN_HOST",
    ],
    [
      "unsubscribeUrl",
      "https://example.com/{contact.attributes.key.nested}",
      "PLACEHOLDER_UNKNOWN",
    ],
    ["providerFeedbackUrl", "https://example.com/{contact.attributes.key}", "PLACEHOLDER_UNKNOWN"],
    ["openTrackingUrl", "https://example.com/{contact.attributes.key}", "PLACEHOLDER_UNKNOWN"],
    ["openTrackingUrl", "https://user@links.example.com/o/{token}", "INVALID"],
    ["openTrackingUrl", "https://:pw@links.example.com/o/{token}", "INVALID"],
    ["openTrackingUrl", "https://links.example.com/o/{token}#top", "INVALID"],
    ["openTrackingUrl", "https:///o/{token}", "INVALID"],
    ["openTrackingUrl", "http://links.example.com/o/{token}", "INSECURE_URL"],
    ["openTrackingUrl", "http://10.0.0.5/o/{token}", "INSECURE_URL"],
    ["openTrackingUrl", "ftp://links.example.com/o/{token}", "INSECURE_URL"],
    ["openTrackingUrl", "https://links.example.com/o/", "PLACEHOLDER_MISSING"],
    ["clickTrackingUrl", "https://links.example.com/c/{token}", "PLACEHOLDER_MISSING"],
    ["clickTrackingUrl", "https://links.example.com/c/{index}", "PLACEHOLDER_MISSING"],
    ["openTrackingUrl", "https://links.example.com/o/{token}/{token}", "PLACEHOLDER_DUPLICATE"],
    [
      "clickTrackingUrl",
      "https://links.example.com/c/{token}/{index}/{index}",
      "PLACEHOLDER_DUPLICATE",
    ],
    ["openTrackingUrl", "https://links.example.com/o/{token}/{index}", "PLACEHOLDER_UNKNOWN"],
    ["openTrackingUrl", "https://links.example.com/o/{token}?c={campaign}", "PLACEHOLDER_UNKNOWN"],
    ["openTrackingUrl", "https://links.example.com/o/{token}}", "PLACEHOLDER_UNKNOWN"],
    ["openTrackingUrl", "https://{token}.links.example.com/o", "PLACEHOLDER_IN_HOST"],
    ["clickTrackingUrl", "https://{index}.example.com/c/{token}", "PLACEHOLDER_IN_HOST"],
  ])("given the %s template %j, when checking, then it fails with %s", (field, template, code) => {
    // WHEN
    const problem = checkEmailLinkTemplate(field, template);

    // THEN
    expect(problem).toBe(code);
  });

  it("given a template of exactly 500 characters, when checking, then the length is accepted", () => {
    // GIVEN
    const prefix = "https://links.example.com/o/{token}/";
    const template = prefix + "a".repeat(500 - prefix.length);

    // WHEN
    const problem = checkEmailLinkTemplate("openTrackingUrl", template);

    // THEN
    expect(template).toHaveLength(500);
    expect(problem).toBeNull();
  });
});

describe("isLoopbackHost", () => {
  it.each([
    ["localhost", true],
    ["LOCALHOST", true],
    ["app.localhost", true],
    ["127.0.0.1", true],
    ["127.10.0.1", true],
    ["[::1]", true],
    ["192.168.1.10", false],
    ["localhost.example.com", false],
  ])("given the host %j, when checking, then loopback is %s", (host, expected) => {
    // WHEN
    const loopback = isLoopbackHost(host);

    // THEN
    expect(loopback).toBe(expected);
  });
});

describe("emailLinkErrorMessage", () => {
  it.each<[EmailLinkField, string, string]>([
    ["openTrackingUrl", "LENGTH", "Use at most 500 characters."],
    ["openTrackingUrl", "INVALID", "Enter an absolute URL"],
    ["openTrackingUrl", "INSECURE_URL", "Use an https URL"],
    ["openTrackingUrl", "PLACEHOLDER_MISSING", "Include {token}."],
    ["clickTrackingUrl", "PLACEHOLDER_MISSING", "Include {token} and {index}."],
    ["openTrackingUrl", "PLACEHOLDER_DUPLICATE", "Use each placeholder only once."],
    ["unsubscribeUrl", "PLACEHOLDER_UNKNOWN", "{message.id}"],
    ["openTrackingUrl", "PLACEHOLDER_UNKNOWN", "Only {token} can be used"],
    ["clickTrackingUrl", "PLACEHOLDER_UNKNOWN", "Only {token} and {index} can be used"],
    [
      "unsubscribeUrl",
      "PLACEHOLDER_MISSING",
      "Include {token} and/or one {contact.attributes.key}.",
    ],
    ["openTrackingUrl", "PLACEHOLDER_IN_HOST", "not in the host name"],
  ])("given the %s error %s, when describing it, then says %j", (field, code, expected) => {
    // WHEN
    const message = emailLinkErrorMessage(field, code);

    // THEN
    expect(message).toContain(expected);
  });

  it("given an unknown code, when describing it, then there is no friendly message", () => {
    // WHEN
    const message = emailLinkErrorMessage("openTrackingUrl", "SOMETHING_NEW");

    // THEN
    expect(message).toBeNull();
  });
});

describe("emailLinkFieldOf", () => {
  it.each([
    ["links.clickTrackingUrl", "clickTrackingUrl"],
    ["unsubscribeUrl", "unsubscribeUrl"],
    ["links.other", null],
    ["root.server", null],
  ])("given the path %j, when resolving it, then the field is %j", (path, expected) => {
    // WHEN
    const field = emailLinkFieldOf(path);

    // THEN
    expect(field).toBe(expected);
  });
});

describe("toEmailLinkValues", () => {
  it("given null and missing templates, when converting, then they become empty strings", () => {
    // GIVEN
    const links = { openTrackingUrl: "https://l.example.com/o/{token}", clickTrackingUrl: null };

    // WHEN
    const values = toEmailLinkValues(links);

    // THEN
    expect(values).toEqual({ ...EMPTY, openTrackingUrl: "https://l.example.com/o/{token}" });
  });
});

describe("changedEmailLinks", () => {
  it("given unchanged values, when diffing, then nothing is sent", () => {
    // GIVEN
    const saved = { ...EMPTY, openTrackingUrl: "https://l.example.com/o/{token}" };

    // WHEN
    const changes = changedEmailLinks(saved, {
      ...saved,
      openTrackingUrl: " https://l.example.com/o/{token} ",
    });

    // THEN
    expect(changes).toEqual({});
  });

  it("given a new, an edited and a cleared template, when diffing, then only those are sent, trimmed, with an empty string as reset", () => {
    // GIVEN
    const saved = {
      ...EMPTY,
      openTrackingUrl: "https://l.example.com/o/{token}",
      providerFeedbackUrl: "https://l.example.com/f/{token}",
      unsubscribeUrl: "https://l.example.com/u/{token}",
    };
    const values = {
      ...saved,
      clickTrackingUrl: "  https://l.example.com/c/{token}/{index}  ",
      openTrackingUrl: "https://l.example.com/open/{token}",
      providerFeedbackUrl: "   ",
    };

    // WHEN
    const changes = changedEmailLinks(saved, values);

    // THEN
    expect(changes).toEqual({
      clickTrackingUrl: "https://l.example.com/c/{token}/{index}",
      openTrackingUrl: "https://l.example.com/open/{token}",
      providerFeedbackUrl: "",
    });
  });
});

describe("fallbackEmailLinkTemplate and effectiveEmailLinkTemplate", () => {
  it("given an empty field, when resolving, then the default is used", () => {
    // WHEN
    const effective = effectiveEmailLinkTemplate("openTrackingUrl", EMPTY, DEFAULTS);

    // THEN
    expect(effective).toBe(DEFAULTS.openTrackingUrl);
  });

  it("given an own template, when resolving, then it wins over the default", () => {
    // GIVEN
    const values = { ...EMPTY, clickTrackingUrl: " https://l.example.com/c/{token}/{index} " };

    // WHEN
    const effective = effectiveEmailLinkTemplate("clickTrackingUrl", values, DEFAULTS);

    // THEN
    expect(effective).toBe("https://l.example.com/c/{token}/{index}");
  });

  it("given a one-click template and no body unsubscribe link, when resolving the body link, then it falls back to the one-click template", () => {
    // GIVEN
    const values = { ...EMPTY, oneClickUnsubscribeUrl: "https://l.example.com/1/{token}" };

    // WHEN
    const fallback = fallbackEmailLinkTemplate("unsubscribeUrl", values, DEFAULTS);
    const effective = effectiveEmailLinkTemplate("unsubscribeUrl", values, DEFAULTS);

    // THEN
    expect(fallback).toBe("https://l.example.com/1/{token}");
    expect(effective).toBe("https://l.example.com/1/{token}");
  });

  it("given no one-click template, when resolving the body unsubscribe link, then the default is used", () => {
    // WHEN
    const fallback = fallbackEmailLinkTemplate("unsubscribeUrl", EMPTY, DEFAULTS);

    // THEN
    expect(fallback).toBe(DEFAULTS.unsubscribeUrl);
  });
});

describe("buildEmailLinkExample", () => {
  it.each([
    ["https://l.example.com/o/{token}", "https://l.example.com/o/a1b2c3d4e5f6"],
    ["https://l.example.com/c?t={token}&i={index}", "https://l.example.com/c?t=a1b2c3d4e5f6&i=0"],
    [
      "https://example.org/u/{contact.attributes.key}?ref={message.id}",
      "https://example.org/u/sample-key?ref=0194f09c-42d0-77ba-90de-8b78ffbe1c52",
    ],
    ["https://l.example.com/static", "https://l.example.com/static"],
    [
      "https://l.example.com/p/{contact.attributes.key}?r={token}",
      "https://l.example.com/p/sample-key?r=a1b2c3d4e5f6",
    ],
  ])("given the template %j, when building the example, then it is %j", (template, expected) => {
    // WHEN
    const example = buildEmailLinkExample(template);

    // THEN
    expect(example).toBe(expected);
  });
});

describe("emailLinkPlaceholderStates", () => {
  it.each<[EmailLinkField, string, [string, string][]]>([
    [
      "clickTrackingUrl",
      "https://l.example.com/c/{token}",
      [
        ["{token}", "included"],
        ["{index}", "missing"],
      ],
    ],
    [
      "unsubscribeUrl",
      "https://l.example.com/u",
      [
        ["{token}", "missing"],
        ["{contact.attributes.key}", "missing"],
      ],
    ],
    [
      "unsubscribeUrl",
      "https://l.example.com/u/{token}",
      [
        ["{token}", "included"],
        ["{contact.attributes.key}", "optional"],
      ],
    ],
    [
      "oneClickUnsubscribeUrl",
      "https://l.example.com/u/{contact.attributes.prefs}",
      [
        ["{token}", "optional"],
        ["{contact.attributes.prefs}", "included"],
      ],
    ],
    [
      "oneClickUnsubscribeUrl",
      "https://l.example.com/u/{contact.attributes.prefs}?r={token}",
      [
        ["{token}", "included"],
        ["{contact.attributes.prefs}", "included"],
      ],
    ],
  ])(
    "given the %s template %j, when listing placeholders, then they are %j",
    (field, template, expected) => {
      // WHEN
      const states = emailLinkPlaceholderStates(field, template);

      // THEN
      expect(states.map(({ placeholder, state }) => [placeholder, state])).toEqual(expected);
    },
  );
});

describe("introducedUnsubscribeAttributes", () => {
  it.each<[string, Partial<EmailLinkValues>, Partial<EmailLinkValues>, string[]]>([
    ["no attribute", {}, { unsubscribeUrl: "https://l.example.com/u/{token}" }, []],
    [
      "a new attribute",
      {},
      { oneClickUnsubscribeUrl: " https://l.example.com/u/{contact.attributes.prefs} " },
      ["prefs"],
    ],
    [
      "a changed attribute",
      { unsubscribeUrl: "https://l.example.com/u/{contact.attributes.old}" },
      { unsubscribeUrl: "https://l.example.com/u/{contact.attributes.new}" },
      ["new"],
    ],
    [
      "the same attribute with a token added",
      { unsubscribeUrl: "https://l.example.com/u/{contact.attributes.prefs}" },
      { unsubscribeUrl: "https://l.example.com/u/{contact.attributes.prefs}?r={token}" },
      [],
    ],
    [
      "a removed attribute",
      { unsubscribeUrl: "https://l.example.com/u/{contact.attributes.prefs}" },
      { unsubscribeUrl: "" },
      [],
    ],
    [
      "the same new attribute in both links",
      {},
      {
        oneClickUnsubscribeUrl: "https://l.example.com/1/{contact.attributes.prefs}",
        unsubscribeUrl: "https://l.example.com/u/{contact.attributes.prefs}?r={token}",
      },
      ["prefs"],
    ],
  ])(
    "given %s, when comparing, then the introduced attributes are %j",
    (_case, saved, values, expected) => {
      // WHEN
      const attributes = introducedUnsubscribeAttributes(
        { ...EMPTY, ...saved },
        { ...EMPTY, ...values },
      );

      // THEN
      expect(attributes).toEqual(expected);
    },
  );
});
