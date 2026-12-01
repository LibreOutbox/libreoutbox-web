import { hasChanges, lineDiff } from "./revision-diff";
import { sampleDataFromVariables } from "./sample-data";
import { countByPart, describeLocation, diagnosticsFor, toProblems } from "./template-problems";

describe("sampleDataFromVariables", () => {
  it("given renderer variables, when building sample data, then data paths and lists are filled", () => {
    // WHEN
    const sample = sampleDataFromVariables([
      "data.order.id",
      "data.items[].name",
      "data.items[].price",
      "contact.attributes.firstName",
      "unsubscribeUrl",
    ]);

    // THEN
    expect(sample).toEqual({
      order: { id: "Sample id" },
      items: [{ name: "Sample name", price: "Sample price" }],
    });
  });

  it.each([[null], [undefined], [[]]])(
    "given no variables (%j), when building sample data, then it is empty",
    (variables) => {
      // WHEN
      const sample = sampleDataFromVariables(variables);

      // THEN
      expect(sample).toEqual({});
    },
  );
});

describe("template problems", () => {
  const problems = toProblems([
    { field: "html", code: "TEMPLATE_SYNTAX_ERROR", message: "Parse error", line: 3, column: 7 },
    {
      field: "html",
      code: "TEMPLATE_UNKNOWN_HELPER",
      message: "Unknown",
      line: 1,
      column: 1,
      partial: "footer",
    },
    { field: "subject", code: "TEMPLATE_SYNTAX_ERROR", message: "Bad" },
    { field: "template", code: "RENDER_MISSING_VARIABLE", message: "Missing" },
  ]);

  it("given problems, when building diagnostics, then only positioned problems of the part outside partials count", () => {
    // WHEN
    const diagnostics = diagnosticsFor(problems, "html");

    // THEN
    expect(diagnostics).toEqual([
      { line: 3, column: 7, message: "Parse error (TEMPLATE_SYNTAX_ERROR)" },
    ]);
  });

  it("given problems, when counting by part, then each part has its count", () => {
    // WHEN
    const counts = countByPart(problems);

    // THEN
    expect(counts).toEqual({ subject: 1, preheader: 0, html: 2, text: 0 });
  });

  it.each([
    [0, "HTML, line 3, column 7"],
    [1, "HTML, line 1, column 1 in partial footer"],
    [3, "template"],
  ])("given problem %i, when describing its location, then returns %j", (index, expected) => {
    // WHEN
    const location = describeLocation(problems[index] ?? problems[0]!);

    // THEN
    expect(location).toBe(expected);
  });
});

describe("lineDiff", () => {
  it("given two texts, when diffing, then added and removed lines are marked", () => {
    // WHEN
    const lines = lineDiff("a\nb\nc", "a\nB\nc");

    // THEN
    expect(lines).toEqual([
      { kind: "same", text: "a" },
      { kind: "removed", text: "b" },
      { kind: "added", text: "B" },
      { kind: "same", text: "c" },
    ]);
    expect(hasChanges(lines)).toBe(true);
    expect(hasChanges(lineDiff("x", "x"))).toBe(false);
  });
});
