import {
  autocompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from "@codemirror/autocomplete";
import type { Extension } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  MatchDecorator,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";

import { TEMPLATE_HELPERS } from "./helper-catalog";

const MUSTACHE = Decoration.mark({ class: "cm-handlebars" });
const MUSTACHE_BLOCK = Decoration.mark({ class: "cm-handlebars cm-handlebars-block" });
const MUSTACHE_COMMENT = Decoration.mark({ class: "cm-handlebars-comment" });

const decorator = new MatchDecorator({
  regexp: /\{\{!--[\s\S]*?--\}\}|\{\{![^}]*\}\}|\{\{[#/>^~]?[^}]*\}\}/g,
  decoration: (match) => {
    const text = match[0];

    if (text.startsWith("{{!")) {
      return MUSTACHE_COMMENT;
    }

    return /^\{\{~?[#/>^]/.test(text) || text.includes("else") ? MUSTACHE_BLOCK : MUSTACHE;
  },
});

/** Highlights Handlebars expressions on top of the HTML or text highlighting. */
const handlebarsHighlight = ViewPlugin.fromClass(
  class {
    decorations;

    constructor(view: EditorView) {
      this.decorations = decorator.createDeco(view);
    }

    update(update: ViewUpdate) {
      this.decorations = decorator.updateDeco(update, this.decorations);
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

const handlebarsTheme = EditorView.baseTheme({
  ".cm-handlebars": {
    color: "var(--brand, #7c3aed)",
    backgroundColor: "color-mix(in oklab, var(--brand, #7c3aed) 10%, transparent)",
    borderRadius: "3px",
  },
  ".cm-handlebars-block": { fontWeight: "600" },
  ".cm-handlebars-comment": { color: "#888", fontStyle: "italic" },
});

export type CompletionVariable = { path: string; type?: string; hint?: string };

/** A partial or layout offered after `{{>`: inserted by key, described by its display name. */
export type CompletionPartial = { key: string; name: string };

/** What the completion offers besides the helpers; read lazily, so it can change after creation. */
export type HandlebarsHints = {
  variables: readonly CompletionVariable[];
  partials: readonly CompletionPartial[];
};

/** Completion options for variables; renderer paths such as `items[].name` lose the brackets. */
export function variableCompletions(variables: readonly CompletionVariable[]): Completion[] {
  const seen = new Set<string>();
  const options: Completion[] = [];

  for (const variable of variables) {
    const label = variable.path.replace(/\[\]/g, "");

    if (!seen.has(label)) {
      seen.add(label);
      options.push({
        label,
        type: "variable",
        detail: variable.hint ?? (variable.path.includes("[]") ? "inside #each" : variable.type),
        boost: 1,
      });
    }
  }

  return options;
}

const HELPER_COMPLETIONS: Completion[] = TEMPLATE_HELPERS.map((helper) => ({
  label: helper.name,
  type: helper.kind === "block" ? "keyword" : "function",
  detail: helper.example,
  info: helper.description,
}));

/**
 * Completion inside `{{ … }}`: partial keys after `{{>` or `{{#>`, block helpers after `{{#`,
 * otherwise helpers and variables.
 */
export function handlebarsCompletionSource(hints: () => HandlebarsHints) {
  return (context: CompletionContext): CompletionResult | null => {
    const line = context.state.doc.lineAt(context.pos);
    const before = line.text.slice(0, context.pos - line.from);
    const open = before.lastIndexOf("{{");

    if (open < 0 || before.lastIndexOf("}}") > open) {
      return null;
    }

    const inside = before.slice(open + 2);
    const word = /[\w.@-]*$/.exec(inside)?.[0] ?? "";
    const from = context.pos - word.length;
    const { variables, partials } = hints();

    if (/^#?>\s*[\w./-]*$/.test(inside)) {
      return {
        from,
        options: partials.map((partial) => ({
          label: partial.key,
          type: "class",
          detail: partial.name,
        })),
        validFor: /^[\w./-]*$/,
      };
    }

    if (/^#\s*\w*$/.test(inside)) {
      return {
        from,
        options: HELPER_COMPLETIONS.filter((option) => option.type === "keyword"),
        validFor: /^\w*$/,
      };
    }

    if (!context.explicit && word.length === 0 && !/[\s(]$/.test(inside) && inside.length > 0) {
      return null;
    }

    return {
      from,
      options: [...HELPER_COMPLETIONS, ...variableCompletions(variables)],
      validFor: /^[\w.@-]*$/,
    };
  };
}

/** Highlighting and completion for Handlebars templates. `hints` is read lazily on every request. */
export function handlebarsExtensions(hints: () => HandlebarsHints): Extension[] {
  return [
    handlebarsHighlight,
    handlebarsTheme,
    autocompletion({ override: [handlebarsCompletionSource(hints)], activateOnTyping: true }),
  ];
}
