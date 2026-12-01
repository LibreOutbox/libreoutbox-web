import {
  appendChild,
  countConditions,
  createCondition,
  createGroup,
  predicateToTree,
  removeNode,
  treeToPredicate,
  UnsupportedPredicateError,
  updateNode,
} from "./tree";
import type { Predicate } from "./types";

describe("predicateToTree / treeToPredicate round trip", () => {
  it.each<[string, Predicate]>([
    ["empty predicate (everyone)", {}],
    [
      "bare comparison from the contract",
      { path: "contact.attributes.plan", op: "eq", value: "pro" },
    ],
    [
      "all group",
      {
        all: [
          { path: "contact.subscribed", op: "eq", value: true },
          { path: "contact.attributes.age", op: "gte", value: 18 },
        ],
      },
    ],
    [
      "any group",
      {
        any: [
          { path: "contact.email", op: "contains", value: "@example.com" },
          { path: "contact.attributes.vip", op: "exists" },
        ],
      },
    ],
    [
      "in with numbers",
      {
        all: [
          { path: "contact.attributes.score", op: "in", value: [1, 2, 3] },
          { path: "contact.email", op: "startsWith", value: "a" },
        ],
      },
    ],
    [
      "path reference value",
      {
        all: [
          { path: "event.data.total", op: "gt", value: { path: "contact.attributes.limit" } },
          { path: "event.name", op: "ne", value: "x" },
        ],
      },
    ],
    ["negated comparison", { not: { path: "contact.attributes.plan", op: "eq", value: "free" } }],
    [
      "negated group",
      {
        not: {
          any: [
            { path: "contact.attributes.a", op: "exists" },
            { path: "contact.attributes.b", op: "exists" },
          ],
        },
      },
    ],
    [
      "nested groups",
      {
        all: [
          { path: "contact.subscribed", op: "eq", value: true },
          {
            any: [
              { path: "contact.attributes.plan", op: "eq", value: "pro" },
              { path: "contact.attributes.plan", op: "eq", value: "team" },
            ],
          },
        ],
      },
    ],
  ])(
    "given %s, when converting to the tree and back, then the JSON is unchanged",
    (_name, predicate) => {
      // WHEN
      const back = treeToPredicate(predicateToTree(predicate));

      // THEN
      expect(back).toEqual(predicate);
    },
  );

  it("given a single-condition all group, when converting back, then it is simplified to the bare comparison", () => {
    // GIVEN
    const predicate: Predicate = { all: [{ path: "contact.email", op: "exists" }] };

    // WHEN
    const back = treeToPredicate(predicateToTree(predicate));

    // THEN
    expect(back).toEqual({ path: "contact.email", op: "exists" });
  });

  it.each([[null], [undefined]])(
    "given %j, when converting, then an empty all group is returned",
    (predicate) => {
      // WHEN
      const tree = predicateToTree(predicate);

      // THEN
      expect(tree).toMatchObject({ kind: "group", combinator: "all", negate: false, children: [] });
    },
  );

  it("given a negated empty root, when converting back, then it is kept as a negated group", () => {
    // GIVEN
    const tree = createGroup({ negate: true });

    // WHEN
    const predicate = treeToPredicate(tree);

    // THEN
    expect(predicate).toEqual({ not: { all: [] } });
  });

  it("given a null comparison value, when converting, then the condition has an empty value", () => {
    // WHEN
    const tree = predicateToTree({ path: "contact.attributes.x", op: "eq", value: null });

    // THEN
    expect(tree.children[0]).toMatchObject({ kind: "condition", value: "", valueType: "string" });
  });

  it.each<[unknown, string]>([
    [{ path: "contact.email", op: "matches", value: "x" }, "known `op`"],
    [{ op: "eq", value: "x" }, "Unsupported predicate keys"],
    [{ path: "contact.email", op: "eq", value: { nested: true } }, "path references"],
    [{ all: ["text"] }, "JSON object"],
    [{ xor: [] }, "Unsupported predicate keys: xor"],
  ])(
    "given the unsupported predicate %j, when converting, then it throws",
    (predicate, message) => {
      // WHEN
      const convert = () => predicateToTree(predicate as Predicate);

      // THEN
      expect(convert).toThrow(UnsupportedPredicateError);
      expect(convert).toThrow(message);
    },
  );
});

describe("treeToPredicate value parsing", () => {
  it.each([
    [
      createCondition({
        path: "contact.attributes.n",
        op: "eq",
        valueType: "number",
        value: " 42 ",
      }),
      42,
    ],
    [
      createCondition({
        path: "contact.attributes.b",
        op: "eq",
        valueType: "boolean",
        value: "true",
      }),
      true,
    ],
    [
      createCondition({ path: "contact.attributes.s", op: "eq", value: " keep spaces " }),
      " keep spaces ",
    ],
    [
      createCondition({ path: "contact.attributes.l", op: "in", value: "a, b,, c " }),
      ["a", "b", "c"],
    ],
  ])(
    "given condition %#, when serialising, then the value has the right type",
    (condition, expected) => {
      // GIVEN
      const tree = createGroup({ children: [condition] });

      // WHEN
      const predicate = treeToPredicate(tree);

      // THEN
      expect(predicate).toMatchObject({ value: expected });
    },
  );

  it("given an exists condition with a stale value, when serialising, then no value is emitted", () => {
    // GIVEN
    const tree = createGroup({
      children: [createCondition({ path: "contact.email", op: "exists", value: "left over" })],
    });

    // WHEN
    const predicate = treeToPredicate(tree);

    // THEN
    expect(predicate).toEqual({ path: "contact.email", op: "exists" });
  });
});

describe("tree editing helpers", () => {
  it("given a nested tree, when adding, updating and removing nodes, then only the target changes", () => {
    // GIVEN
    const inner = createGroup({ combinator: "any" });
    const root = createGroup({ children: [inner] });
    const condition = createCondition({ path: "contact.email", op: "exists" });

    // WHEN
    const withChild = appendChild(root, inner.id, condition);
    const updated = updateNode(withChild, condition.id, (node) => ({
      ...node,
      path: "contact.subscribed",
    }));
    const removed = removeNode(updated, condition.id);

    // THEN
    expect(countConditions(withChild)).toBe(1);
    expect(treeToPredicate(updated)).toEqual({
      all: [{ any: [{ path: "contact.subscribed", op: "exists" }] }],
    });
    expect(countConditions(removed)).toBe(0);
    expect(root.children).toHaveLength(1);
  });

  it("given the root id, when updating it with a group, then the root is replaced", () => {
    // GIVEN
    const root = createGroup();

    // WHEN
    const updated = updateNode(
      root,
      root.id,
      (node) => ({ ...node, combinator: "any" }) as typeof root,
    );
    const ignored = updateNode(root, root.id, () => createCondition());

    // THEN
    expect(updated.combinator).toBe("any");
    expect(ignored).toBe(root);
  });

  it("given a condition id, when appending to it, then the tree is unchanged", () => {
    // GIVEN
    const condition = createCondition();
    const root = createGroup({ children: [condition] });

    // WHEN
    const result = appendChild(root, condition.id, createCondition());

    // THEN
    expect(countConditions(result)).toBe(1);
  });
});
