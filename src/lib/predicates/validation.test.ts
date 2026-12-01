import { joinPath, PATH_ROOTS, rootsForScopes, splitPath, validatePath } from "./paths";
import { createCondition, createGroup } from "./tree";
import type { ConditionNode } from "./types";
import { validatePredicateTree } from "./validation";

const ALL_SCOPES = ["contact", "event", "run"] as const;

function issuesFor(
  condition: Partial<ConditionNode>,
  scopes: readonly ("contact" | "event" | "run")[] = ALL_SCOPES,
) {
  return validatePredicateTree(createGroup({ children: [createCondition(condition)] }), scopes);
}

describe("validatePredicateTree", () => {
  it.each<Partial<ConditionNode>>([
    { path: "contact.email", op: "contains", value: "@" },
    { path: "contact.subscribed", op: "eq", valueType: "boolean", value: "true" },
    { path: "contact.attributes.plan", op: "in", value: "pro, team" },
    { path: "contact.attributes.age", op: "gte", valueType: "number", value: "18" },
    { path: "contact.attributes.signedUpAt", op: "lt", value: "2026-01-01T00:00:00Z" },
    { path: "contact.attributes.nickname", op: "eq", value: "" },
    { path: "contact.attributes.vip", op: "exists", value: "" },
    { path: "event.data.total", op: "gt", valueMode: "path", value: "run.data.threshold" },
  ])("given the valid condition %j, when validating, then there are no issues", (condition) => {
    // WHEN
    const issues = issuesFor(condition);

    // THEN
    expect(issues).toEqual([]);
  });

  it.each<[Partial<ConditionNode>, string, string]>([
    [{ path: "" }, "path", "Choose a field."],
    [{ path: "contact.phone" }, "path", "Unknown field."],
    [{ path: "contact.attributes." }, "path", "Enter a key"],
    [{ path: "contact.attributes.bad key" }, "path", "Enter a key"],
    [
      { path: "contact.attributes.n", valueType: "number", value: "abc" },
      "value",
      "Enter a number.",
    ],
    [{ path: "contact.attributes.n", valueType: "number", value: "" }, "value", "Enter a value."],
    [
      { path: "contact.attributes.b", valueType: "boolean", value: "maybe" },
      "value",
      "Choose true or false.",
    ],
    [{ path: "contact.attributes.l", op: "in", value: " , " }, "value", "at least one value"],
    [
      { path: "contact.attributes.n", op: "in", valueType: "number", value: "1, x" },
      "value",
      "Enter a number.",
    ],
    [
      { path: "contact.attributes.b", op: "gt", valueType: "boolean", value: "true" },
      "value",
      "Comparisons need",
    ],
    [
      { path: "contact.email", op: "eq", valueMode: "path", value: "nowhere" },
      "value",
      "Unknown field.",
    ],
  ])(
    "given the invalid condition %j, when validating, then the %s field is flagged",
    (condition, field, message) => {
      // WHEN
      const issues = issuesFor(condition);

      // THEN
      const issue = issues.find((candidate) => candidate.field === field);
      expect(issue?.message).toContain(message);
    },
  );

  it("given an audience (contact scope only), when a condition reads event data, then it is rejected", () => {
    // WHEN
    const issues = issuesFor({ path: "event.data.total", op: "exists" }, ["contact"]);

    // THEN
    expect(issues).toEqual([
      expect.objectContaining({ field: "path", message: "Event data is not available here." }),
    ]);
  });

  it("given an empty nested group, when validating, then it is flagged but an empty root is allowed", () => {
    // GIVEN
    const emptyGroup = createGroup();
    const tree = createGroup({ children: [emptyGroup] });

    // WHEN
    const nestedIssues = validatePredicateTree(tree, ALL_SCOPES);
    const rootIssues = validatePredicateTree(createGroup(), ALL_SCOPES);

    // THEN
    expect(nestedIssues).toEqual([
      { nodeId: emptyGroup.id, field: "group", message: "Add a condition or remove this group." },
    ]);
    expect(rootIssues).toEqual([]);
  });
});

describe("paths", () => {
  it.each([
    ["contact.email", "contact.email", ""],
    ["contact.attributes.plan", "contact.attributes", "plan"],
    ["event.data.order.total", "event.data", "order.total"],
    ["run.data.x", "run.data", "x"],
  ])("given %s, when splitting, then root %s and key %j", (path, rootId, key) => {
    // WHEN
    const result = splitPath(path);

    // THEN
    expect(result.root?.id).toBe(rootId);
    expect(result.key).toBe(key);
  });

  it("given an unknown path, when splitting, then there is no root", () => {
    // WHEN
    const result = splitPath("weird.path");

    // THEN
    expect(result).toEqual({ root: null, key: "weird.path" });
  });

  it("given each root, when joining with a key, then fixed roots ignore the key", () => {
    // WHEN
    const joined = PATH_ROOTS.map((root) => joinPath(root, " plan "));

    // THEN
    expect(joined).toEqual([
      "contact.email",
      "contact.subscribed",
      "contact.attributes.plan",
      "event.name",
      "event.data.plan",
      "run.data.plan",
    ]);
  });

  it("given scopes, when listing roots, then only matching roots are returned", () => {
    // WHEN
    const roots = rootsForScopes(["contact"]).map((root) => root.id);

    // THEN
    expect(roots).toEqual(["contact.email", "contact.subscribed", "contact.attributes"]);
  });

  it("given a valid path, when validating, then returns null", () => {
    // WHEN
    const error = validatePath("event.name", ["event"]);

    // THEN
    expect(error).toBeNull();
  });
});
