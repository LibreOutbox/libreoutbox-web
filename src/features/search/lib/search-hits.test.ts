import type { SearchHit } from "../api/search";
import { groupSearchHits, isQuickSearchShortcut, searchHitHref } from "./search-hits";

function hit(type: SearchHit["type"], id = "11111111-1111-1111-1111-111111111111"): SearchHit {
  return { type, id, label: `${type} label` };
}

describe("groupSearchHits", () => {
  it("given hits of several types, when grouping, then groups follow the server order and skip empty types", () => {
    // GIVEN
    const hits = [
      hit("SEQUENCE", "w"),
      hit("CONTACT", "c1"),
      hit("CONTACT", "c2"),
      hit("EVENT", "e"),
    ];

    // WHEN
    const groups = groupSearchHits(hits);

    // THEN
    expect(groups.map((group) => [group.label, group.hits.map((item) => item.id)])).toEqual([
      ["Contacts", ["c1", "c2"]],
      ["Events", ["e"]],
      ["Sequences", ["w"]],
    ]);
  });

  it("given no hits, when grouping, then there are no groups", () => {
    // WHEN
    const groups = groupSearchHits([]);

    // THEN
    expect(groups).toEqual([]);
  });
});

describe("searchHitHref", () => {
  it.each([
    ["CONTACT", "/contacts/a%2Fb"],
    ["MESSAGE", "/messages/a%2Fb"],
    ["EVENT", "/events?q=a%2Fb"],
    ["CAMPAIGN", "/campaigns/a%2Fb"],
    ["TEMPLATE", "/templates/a%2Fb"],
    ["SEQUENCE", "/sequences/a%2Fb"],
    ["AUDIENCE", "/audiences/a%2Fb"],
    ["WEBHOOK", "/settings/webhooks?q=a%2Fb"],
  ] as const)("given a %s hit, when linking, then it opens %s", (type, expected) => {
    // WHEN
    const href = searchHitHref({ type, id: "a/b" });

    // THEN
    expect(href).toBe(expected);
  });
});

describe("isQuickSearchShortcut", () => {
  it.each([
    [{ key: "k", metaKey: true, ctrlKey: false, altKey: false, shiftKey: false }, true],
    [{ key: "K", metaKey: false, ctrlKey: true, altKey: false, shiftKey: false }, true],
    [{ key: "k", metaKey: false, ctrlKey: false, altKey: false, shiftKey: false }, false],
    [{ key: "k", metaKey: true, ctrlKey: false, altKey: false, shiftKey: true }, false],
    [{ key: "k", metaKey: false, ctrlKey: true, altKey: true, shiftKey: false }, false],
    [{ key: "j", metaKey: true, ctrlKey: false, altKey: false, shiftKey: false }, false],
  ])("given %j, when checking, then the shortcut is %s", (event, expected) => {
    // WHEN
    const result = isQuickSearchShortcut(event);

    // THEN
    expect(result).toBe(expected);
  });
});
