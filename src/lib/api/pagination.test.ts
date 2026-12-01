import {
  clampPageParams,
  flattenCursorPages,
  formatSort,
  nextSort,
  parseSort,
  popCursor,
  pushCursor,
  summarizeOffsetPage,
  toSortParam,
} from "./pagination";

describe("clampPageParams", () => {
  it.each([
    ["2", "50", { page: 2, size: 50 }],
    ["0", "100", { page: 0, size: 100 }],
    ["0", "101", { page: 0, size: 100 }],
    ["-1", "0", { page: 0, size: 20 }],
    ["abc", "1.5", { page: 0, size: 20 }],
    [undefined, undefined, { page: 0, size: 20 }],
  ])("given page %j and size %j, when clamping, then returns %j", (page, size, expected) => {
    // WHEN
    const result = clampPageParams(page, size);

    // THEN
    expect(result).toEqual(expected);
  });
});

describe("parseSort", () => {
  const allowed = ["createdAt", "email"];

  it.each([
    ["email,asc", { field: "email", direction: "asc" }],
    ["createdAt,desc", { field: "createdAt", direction: "desc" }],
    ["email", { field: "email", direction: "asc" }],
    ["name,asc", null],
    ["email,sideways", null],
    ["", null],
    [null, null],
  ])("given %j, when parsing against the allow-list, then returns %j", (value, expected) => {
    // WHEN
    const sort = parseSort(value, allowed);

    // THEN
    expect(sort).toEqual(expected);
  });
});

describe("formatSort and toSortParam", () => {
  it("given a sort, when formatting, then the URL and API forms are produced", () => {
    // GIVEN
    const sort = { field: "email", direction: "desc" } as const;

    // WHEN
    const url = formatSort(sort);
    const param = toSortParam(sort);

    // THEN
    expect(url).toBe("email,desc");
    expect(param).toEqual(["email,desc"]);
  });

  it("given the default order, when formatting, then nothing is sent", () => {
    // WHEN
    const url = formatSort(null);
    const param = toSortParam(null);

    // THEN
    expect(url).toBeUndefined();
    expect(param).toBeUndefined();
  });
});

describe("nextSort", () => {
  it.each([
    [null, "email", { field: "email", direction: "asc" }],
    [{ field: "email", direction: "asc" } as const, "email", { field: "email", direction: "desc" }],
    [{ field: "email", direction: "desc" } as const, "email", null],
    [
      { field: "createdAt", direction: "desc" } as const,
      "email",
      { field: "email", direction: "asc" },
    ],
  ])("given %j, when clicking %s, then the sort becomes %j", (current, field, expected) => {
    // WHEN
    const sort = nextSort(current, field);

    // THEN
    expect(sort).toEqual(expected);
  });
});

describe("summarizeOffsetPage", () => {
  it("given a counted middle page, when summarizing, then positions and totals are computed", () => {
    // WHEN
    const summary = summarizeOffsetPage(
      { number: 1, size: 20, totalElements: 45, hasNext: true },
      20,
    );

    // THEN
    expect(summary).toEqual({
      page: 1,
      hasPrevious: true,
      hasNext: true,
      firstItem: 21,
      lastItem: 40,
      totalElements: 45,
      totalPages: 3,
    });
  });

  it("given an uncounted empty first page, when summarizing, then totals are unknown and positions zero", () => {
    // WHEN
    const summary = summarizeOffsetPage(
      { number: 0, size: 20, totalElements: null, hasNext: false },
      0,
    );

    // THEN
    expect(summary).toMatchObject({
      hasPrevious: false,
      firstItem: 0,
      lastItem: 0,
      totalElements: null,
      totalPages: null,
    });
  });
});

describe("cursor history", () => {
  it("given visited pages, when going back, then the cursors unwind to the first page", () => {
    // GIVEN
    const history = pushCursor(pushCursor([], ""), "c2");

    // WHEN
    const first = popCursor(history);
    const second = popCursor(first.history);
    const beyond = popCursor(second.history);

    // THEN
    expect(first).toEqual({ previous: "c2", history: [""] });
    expect(second).toEqual({ previous: "", history: [] });
    expect(beyond).toEqual({ previous: "", history: [] });
  });
});

describe("flattenCursorPages", () => {
  const meta = (nextCursor: string | null) => ({
    number: null,
    size: 2,
    totalElements: null,
    hasNext: nextCursor !== null,
    nextCursor,
  });

  it("given loaded pages, when flattening, then items are concatenated and more follow the last cursor", () => {
    // WHEN
    const result = flattenCursorPages([
      { items: [1, 2], page: meta("c2") },
      { items: [3], page: meta("c3") },
    ]);

    // THEN
    expect(result).toEqual({ items: [1, 2, 3], hasMore: true });
  });

  it.each([[undefined], [[{ items: [1], page: meta(null) }]]])(
    "given %j, when flattening, then there is nothing more",
    (pages) => {
      // WHEN
      const result = flattenCursorPages(pages);

      // THEN
      expect(result.hasMore).toBe(false);
    },
  );
});
