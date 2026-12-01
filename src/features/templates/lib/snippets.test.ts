import { TEMPLATE_HELPERS } from "./helper-catalog";
import {
  applyInsertion,
  expandSnippet,
  layoutInsertion,
  partialInsertion,
  toHandlebarsPath,
  toSingleLine,
  variableInsertion,
  type Insertion,
} from "./snippets";

function selected(insertion: Insertion) {
  return insertion.text.slice(insertion.selectFrom, insertion.selectTo);
}

describe("expandSnippet", () => {
  it("given a block helper and no selection, when expanding, then open and close tags are inserted and the first placeholder is selected", () => {
    // WHEN
    const insertion = expandSnippet("{{#if ${condition}}}\n$|\n{{/if}}", "");

    // THEN
    expect(insertion.text).toBe("{{#if condition}}\n\n{{/if}}");
    expect(selected(insertion)).toBe("condition");
  });

  it("given a block helper and selected text, when expanding, then the selection becomes the body", () => {
    // WHEN
    const insertion = expandSnippet("{{#each ${list} as |item|}}\n$|\n{{/each}}", "<li>x</li>");

    // THEN
    expect(insertion.text).toBe("{{#each list as |item|}}\n<li>x</li>\n{{/each}}");
    expect(selected(insertion)).toBe("list");
  });

  it("given a block without placeholders, when expanding, then the body is selected", () => {
    // WHEN
    const insertion = expandSnippet("{{#x}}\n$|\n{{/x}}", "body");

    // THEN
    expect(selected(insertion)).toBe("body");
  });

  it.each([["data.total"], ["{{data.total}}"], ["{{ data.total }}"]])(
    "given the selected path %j and an inline helper, when expanding, then it becomes the first argument and the next placeholder is selected",
    (selection) => {
      // WHEN
      const insertion = expandSnippet('{{default ${value} "${fallback}"}}', selection);

      // THEN
      expect(insertion.text).toBe('{{default data.total "fallback"}}');
      expect(selected(insertion)).toBe("fallback");
    },
  );

  it("given a selected path and a single-argument helper, when expanding, then the caret goes to the end", () => {
    // WHEN
    const insertion = expandSnippet("{{uppercase ${value}}}", "data.code");

    // THEN
    expect(insertion).toEqual({ text: "{{uppercase data.code}}", selectFrom: 23, selectTo: 23 });
  });

  it("given selected prose and an inline helper, when expanding, then the prose is kept in front", () => {
    // WHEN
    const insertion = expandSnippet("{{uppercase ${value}}}", "Hello world");

    // THEN
    expect(insertion.text).toBe("Hello world{{uppercase value}}");
    expect(selected(insertion)).toBe("value");
  });

  it("given a template without placeholders, when expanding, then the caret goes to the end", () => {
    // WHEN
    const insertion = expandSnippet("{{@index}}", "");

    // THEN
    expect(insertion).toEqual({ text: "{{@index}}", selectFrom: 10, selectTo: 10 });
  });

  it.each(TEMPLATE_HELPERS.map((helper) => [helper.name, helper.snippet] as const))(
    "given the %s helper, when expanding without a selection, then every opened block is closed",
    (_name, snippet) => {
      // WHEN
      const { text } = expandSnippet(snippet, "");

      // THEN
      const opened = [...text.matchAll(/\{\{#(\w+)/g)].map((match) => match[1]);
      const closed = [...text.matchAll(/\{\{\/(\w+)\}\}/g)].map((match) => match[1]);
      expect(closed).toEqual(opened.reverse());
      expect(text).not.toMatch(/\$\{|\$\|/);
    },
  );
});

describe("layoutInsertion", () => {
  it("given no selection, when inserting a layout, then it is a block with the caret inside", () => {
    // WHEN
    const insertion = layoutInsertion("layouts/main", "");

    // THEN
    expect(insertion.text).toBe("{{#> layouts/main}}\n\n{{/layouts/main}}");
    expect(insertion.selectFrom).toBe("{{#> layouts/main}}\n".length);
    expect(insertion.selectTo).toBe(insertion.selectFrom);
  });

  it("given selected content, when inserting a layout, then the layout wraps it and keeps it selected", () => {
    // WHEN
    const insertion = layoutInsertion("layout", "<p>Hi</p>\n<p>Bye</p>");

    // THEN
    expect(insertion.text).toBe("{{#> layout}}\n<p>Hi</p>\n<p>Bye</p>\n{{/layout}}");
    expect(selected(insertion)).toBe("<p>Hi</p>\n<p>Bye</p>");
  });
});

describe("partialInsertion", () => {
  it("given a partial, when inserting, then it is a partial call with the caret after it", () => {
    // WHEN
    const insertion = partialInsertion("footer");

    // THEN
    expect(insertion).toEqual({ text: "{{> footer}}", selectFrom: 12, selectTo: 12 });
  });
});

describe("variableInsertion", () => {
  it.each([
    [{ path: "contact.email", type: "string" }, "{{contact.email}}"],
    [{ path: "data.first name", type: "string" }, "{{data.[first name]}}"],
    [{ path: "data.order-id", type: "number" }, "{{data.order-id}}"],
    [{ path: "data.2fa", type: "boolean" }, "{{data.[2fa]}}"],
  ])("given the variable %j, when inserting, then %j is inserted", (variable, expected) => {
    // WHEN
    const insertion = variableInsertion(variable, "");

    // THEN
    expect(insertion.text).toBe(expected);
    expect(insertion.selectFrom).toBe(expected.length);
  });

  it("given a list, when inserting, then an each block wraps the selection", () => {
    // WHEN
    const insertion = variableInsertion({ path: "data.items", type: "array" }, "<li></li>");

    // THEN
    expect(insertion.text).toBe("{{#each data.items as |item|}}\n<li></li>\n{{/each}}");
    expect(selected(insertion)).toBe("<li></li>");
  });
});

describe("toHandlebarsPath", () => {
  it("given a data variable, when converting, then @ roots are kept", () => {
    // WHEN
    const path = toHandlebarsPath("@root.data");

    // THEN
    expect(path).toBe("@root.data");
  });
});

describe("toSingleLine", () => {
  it("given a multi-line insertion, when flattening, then line breaks go and the selection follows", () => {
    // GIVEN
    const insertion = expandSnippet("{{#if ${condition}}}\n$|\n{{/if}}", "Hi");

    // WHEN
    const flat = toSingleLine(insertion);

    // THEN
    expect(flat.text).toBe("{{#if condition}}Hi{{/if}}");
    expect(selected(flat)).toBe("condition");
  });

  it("given a wrapped selection, when flattening, then the selection still covers it", () => {
    // WHEN
    const flat = toSingleLine(layoutInsertion("layout", "Hi"));

    // THEN
    expect(selected(flat)).toBe("Hi");
  });
});

describe("applyInsertion", () => {
  it("given a value and a range, when applying, then the range is replaced and the selection is absolute", () => {
    // WHEN
    const result = applyInsertion("Hello NAME!", 6, 10, {
      text: "{{x}}",
      selectFrom: 2,
      selectTo: 3,
    });

    // THEN
    expect(result).toEqual({ value: "Hello {{x}}!", selectionStart: 8, selectionEnd: 9 });
  });
});
