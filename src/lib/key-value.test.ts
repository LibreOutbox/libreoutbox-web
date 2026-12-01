import {
  emptyRow,
  keyValueRowsSchema,
  recordToRows,
  rowsToRecord,
  type KeyValueRow,
} from "./key-value";

describe("recordToRows / rowsToRecord", () => {
  it("given an object with every JSON type, when converting both ways, then values survive the round trip", () => {
    // GIVEN
    const record = {
      firstName: "Ada",
      age: 36,
      vip: true,
      deletedAt: null,
      tags: ["a", "b"],
      address: { city: "London" },
    };

    // WHEN
    const rows = recordToRows(record);
    const back = rowsToRecord(rows);

    // THEN
    expect(rows.map((row) => row.type)).toEqual([
      "string",
      "number",
      "boolean",
      "null",
      "json",
      "json",
    ]);
    expect(back).toEqual(record);
  });

  it("given missing attributes, when converting, then no rows are produced", () => {
    // WHEN
    const rows = recordToRows(undefined);

    // THEN
    expect(rows).toEqual([]);
  });

  it("given keys with surrounding spaces, when converting to an object, then keys are trimmed", () => {
    // WHEN
    const record = rowsToRecord([{ key: " plan ", type: "string", value: "pro" }]);

    // THEN
    expect(record).toEqual({ plan: "pro" });
  });
});

describe("keyValueRowsSchema", () => {
  it("given valid rows, when validating, then they pass", () => {
    // GIVEN
    const rows: KeyValueRow[] = [
      { key: "plan", type: "string", value: "" },
      { key: "seats", type: "number", value: "0" },
      { key: "trial", type: "boolean", value: "false" },
      { key: "meta", type: "json", value: '{"a":1}' },
      { key: "gone", type: "null", value: "" },
    ];

    // WHEN
    const result = keyValueRowsSchema.safeParse(rows);

    // THEN
    expect(result.success).toBe(true);
  });

  it.each<[KeyValueRow[], string, (string | number)[]]>([
    [[emptyRow()], "Key is required.", [0, "key"]],
    [
      [
        { key: "a", type: "string", value: "" },
        { key: " a", type: "string", value: "" },
      ],
      "Keys must be unique.",
      [1, "key"],
    ],
    [[{ key: "n", type: "number", value: "12abc" }], "Enter a number.", [0, "value"]],
    [[{ key: "n", type: "number", value: " " }], "Enter a number.", [0, "value"]],
    [[{ key: "b", type: "boolean", value: "yes" }], "Choose true or false.", [0, "value"]],
    [[{ key: "j", type: "json", value: "{oops" }], "Enter valid JSON.", [0, "value"]],
    [
      [{ key: "k".repeat(101), type: "string", value: "" }],
      "Use at most 100 characters.",
      [0, "key"],
    ],
  ])(
    "given invalid rows, when validating, then the error %#  points at the field",
    (rows, message, path) => {
      // WHEN
      const result = keyValueRowsSchema.safeParse(rows);

      // THEN
      expect(result.success).toBe(false);
      expect(result.error?.issues).toContainEqual(expect.objectContaining({ message, path }));
    },
  );
});
