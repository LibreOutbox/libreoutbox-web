import { CompletionContext } from "@codemirror/autocomplete";
import { EditorState } from "@codemirror/state";

import { handlebarsCompletionSource, variableCompletions } from "./handlebars-extensions";

function complete(text: string, explicit = false) {
  const state = EditorState.create({ doc: text });
  const source = handlebarsCompletionSource(() => ({
    variables: [
      { path: "contact.email", type: "string" },
      { path: "data.items[].name" },
      { path: "data.order.id", type: "number" },
    ],
    partials: [
      { key: "footer", name: "Footer" },
      { key: "layouts/main", name: "Main layout" },
    ],
  }));

  return source(new CompletionContext(state, text.length, explicit));
}

function labels(text: string, explicit = false) {
  return complete(text, explicit)?.options.map((option) => option.label) ?? null;
}

describe("handlebarsCompletionSource", () => {
  it("given a partial call, when completing, then partial keys are offered with their names", () => {
    // WHEN
    const result = complete("<p>{{> fo")?.options.map((option) => [option.label, option.detail]);

    // THEN
    expect(result).toEqual([
      ["footer", "Footer"],
      ["layouts/main", "Main layout"],
    ]);
  });

  it("given a layout block, when completing, then partial keys are offered", () => {
    // WHEN
    const result = labels("{{#> ");

    // THEN
    expect(result).toContain("layouts/main");
  });

  it("given a block opener, when completing, then only block helpers are offered", () => {
    // WHEN
    const result = labels("{{#e");

    // THEN
    expect(result).toEqual(["if", "unless", "each", "with"]);
  });

  it("given a plain expression, when completing, then helpers and variables are offered", () => {
    // WHEN
    const result = labels("Hi {{con");

    // THEN
    expect(result).toEqual(
      expect.arrayContaining(["default", "contact.email", "data.items.name", "data.order.id"]),
    );
  });

  it.each([["Hello world"], ["{{name}} and more"]])(
    "given text outside an expression %j, when completing, then nothing is offered",
    (text) => {
      // WHEN
      const result = complete(text);

      // THEN
      expect(result).toBeNull();
    },
  );
});

describe("variableCompletions", () => {
  it("given duplicate paths, when building, then each label appears once with its type or hint", () => {
    // WHEN
    const options = variableCompletions([
      { path: "contact.email", type: "string" },
      { path: "contact.email", type: "string" },
      { path: "campaign.name", type: "string", hint: "Campaign sends only" },
    ]);

    // THEN
    expect(options.filter((option) => option.label === "contact.email")).toHaveLength(1);
    expect(options.find((option) => option.label === "contact.email")?.detail).toBe("string");
    expect(options.find((option) => option.label === "campaign.name")?.detail).toBe(
      "Campaign sends only",
    );
  });
});
