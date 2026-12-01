import { BLOCK_HELPER_NAMES, TEMPLATE_HELPERS } from "./helper-catalog";

/** The renderer's fixed helper set (libreoutbox-renderer `src/engine/helpers/catalog.ts`). */
const RENDERER_BLOCK_HELPERS = ["if", "unless", "each", "with"];
const RENDERER_INLINE_HELPERS = [
  "lookup",
  "eq",
  "ne",
  "lt",
  "gt",
  "and",
  "or",
  "not",
  "default",
  "uppercase",
  "lowercase",
  "formatDate",
  "formatNumber",
];

describe("TEMPLATE_HELPERS", () => {
  it("given the renderer's helper set, when comparing, then the catalog lists exactly those helpers", () => {
    // WHEN
    const names = TEMPLATE_HELPERS.map((helper) => helper.name).sort();

    // THEN
    expect(names).toEqual([...RENDERER_BLOCK_HELPERS, ...RENDERER_INLINE_HELPERS].sort());
    expect([...BLOCK_HELPER_NAMES].sort()).toEqual([...RENDERER_BLOCK_HELPERS].sort());
  });

  it.each(TEMPLATE_HELPERS.map((helper) => [helper.name, helper] as const))(
    "given the %s helper, when reading its entry, then the example uses it",
    (name, helper) => {
      // WHEN
      const usesHelper = new RegExp(`[#({]${name}\\b`).test(helper.example);

      // THEN
      expect(usesHelper).toBe(true);
      expect(helper.description.length).toBeGreaterThan(0);
    },
  );
});
