/**
 * The helpers the template renderer supports, for the Helpers menu and autocompletion. This is the
 * dashboard's single list of them; it mirrors the renderer's fixed set (`BLOCK_HELPERS` and
 * `INLINE_HELPERS` in libreoutbox-renderer `src/engine/helpers/catalog.ts`). Templates may call
 * nothing else: the renderer rejects other helper names when the draft is saved.
 *
 * `snippet` is what the menu inserts. `${name}` marks a placeholder (the first one is selected
 * after inserting) and `$|` marks the body of a block, where the selection or the cursor goes.
 */
export type HelperKind = "block" | "condition" | "inline";

export type TemplateHelper = {
  name: string;
  kind: HelperKind;
  description: string;
  example: string;
  snippet: string;
};

export const TEMPLATE_HELPERS: readonly TemplateHelper[] = [
  {
    name: "if",
    kind: "block",
    description: "Renders the block when the value is truthy. Supports {{else}}.",
    example: "{{#if data.paid}}Paid{{else}}Due{{/if}}",
    snippet: "{{#if ${condition}}}\n$|\n{{/if}}",
  },
  {
    name: "unless",
    kind: "block",
    description: "Renders the block when the value is falsy.",
    example: "{{#unless contact.subscribed}}…{{/unless}}",
    snippet: "{{#unless ${condition}}}\n$|\n{{/unless}}",
  },
  {
    name: "each",
    kind: "block",
    description: "Repeats the block for every item. @index, @first, @last and @key are available.",
    example: "{{#each data.items as |item|}}{{item.name}}{{/each}}",
    snippet: "{{#each ${list} as |item|}}\n$|\n{{/each}}",
  },
  {
    name: "with",
    kind: "block",
    description: "Changes the context to the object inside the block.",
    example: "{{#with data.order}}{{id}}{{/with}}",
    snippet: "{{#with ${object}}}\n$|\n{{/with}}",
  },
  {
    name: "eq",
    kind: "condition",
    description: "True when both values are strictly equal.",
    example: '{{#if (eq data.plan "pro")}}…{{/if}}',
    snippet: '{{#if (eq ${value} "${other}")}}\n$|\n{{/if}}',
  },
  {
    name: "ne",
    kind: "condition",
    description: "True when the values differ.",
    example: '{{#if (ne data.plan "free")}}…{{/if}}',
    snippet: '{{#if (ne ${value} "${other}")}}\n$|\n{{/if}}',
  },
  {
    name: "lt",
    kind: "condition",
    description: "True when the first value is less than the second (numbers or strings).",
    example: "{{#if (lt data.stock 5)}}…{{/if}}",
    snippet: "{{#if (lt ${value} ${limit})}}\n$|\n{{/if}}",
  },
  {
    name: "gt",
    kind: "condition",
    description: "True when the first value is greater than the second (numbers or strings).",
    example: "{{#if (gt data.total 100)}}…{{/if}}",
    snippet: "{{#if (gt ${value} ${limit})}}\n$|\n{{/if}}",
  },
  {
    name: "and",
    kind: "condition",
    description: "True when all values are truthy.",
    example: "{{#if (and data.paid data.shipped)}}…{{/if}}",
    snippet: "{{#if (and ${first} ${second})}}\n$|\n{{/if}}",
  },
  {
    name: "or",
    kind: "condition",
    description: "True when any value is truthy.",
    example: "{{#if (or data.gift data.free)}}…{{/if}}",
    snippet: "{{#if (or ${first} ${second})}}\n$|\n{{/if}}",
  },
  {
    name: "not",
    kind: "condition",
    description: "Inverts a value's truthiness.",
    example: "{{#if (not data.trial)}}…{{/if}}",
    snippet: "{{#if (not ${value})}}\n$|\n{{/if}}",
  },
  {
    name: "default",
    kind: "inline",
    description: "The value, or the fallback when it is missing, null or empty.",
    example: '{{default contact.attributes.firstName "there"}}',
    snippet: '{{default ${value} "${fallback}"}}',
  },
  {
    name: "lookup",
    kind: "inline",
    description: "Reads a property or index by a dynamic key.",
    example: "{{lookup data.prices data.plan}}",
    snippet: "{{lookup ${object} ${key}}}",
  },
  {
    name: "uppercase",
    kind: "inline",
    description: "Upper case of a string, number or boolean.",
    example: "{{uppercase data.code}}",
    snippet: "{{uppercase ${value}}}",
  },
  {
    name: "lowercase",
    kind: "inline",
    description: "Lower case of a string, number or boolean.",
    example: "{{lowercase contact.email}}",
    snippet: "{{lowercase ${value}}}",
  },
  {
    name: "formatDate",
    kind: "inline",
    description:
      "Formats an ISO date or epoch milliseconds. Options: dateStyle, timeStyle, locale, timeZone.",
    example: '{{formatDate data.shippedAt dateStyle="long" timeZone="Europe/Berlin"}}',
    snippet: '{{formatDate ${value} dateStyle="long"}}',
  },
  {
    name: "formatNumber",
    kind: "inline",
    description:
      "Formats a number. Options: style, currency, minimum/maximumFractionDigits, useGrouping, locale.",
    example: '{{formatNumber data.total style="currency" currency="EUR"}}',
    snippet: '{{formatNumber ${value} style="currency" currency="EUR"}}',
  },
];

/** Helpers that open a block (`{{#name}}…{{/name}}`). */
export const BLOCK_HELPER_NAMES: readonly string[] = TEMPLATE_HELPERS.filter(
  (helper) => helper.kind === "block",
).map((helper) => helper.name);

export const HELPER_KIND_LABELS: Record<HelperKind, string> = {
  block: "Blocks",
  condition: "Conditions",
  inline: "Values and formatting",
};
