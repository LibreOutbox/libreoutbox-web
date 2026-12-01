import { buildVariableGroups, collectDataVariables, jsonType } from "./variable-tree";

const SERVER = [
  { path: "contact", type: "object" },
  { path: "contact.email", type: "string" },
  { path: "contact.attributes", type: "object" },
  { path: "contact.attributes.firstName", type: "string" },
  { path: "data", type: "object" },
  { path: "data.saved", type: "string" },
  { path: "workspace", type: "object" },
  { path: "workspace.name", type: "string" },
  { path: "unsubscribeUrl", type: "string" },
];

function paths(groups: ReturnType<typeof buildVariableGroups>, key: string) {
  return groups.find((group) => group.key === key)?.variables.map((variable) => variable.path);
}

describe("buildVariableGroups", () => {
  it("given server variables and no local data, when grouping, then they are grouped by source without bare roots", () => {
    // WHEN
    const groups = buildVariableGroups(SERVER, null);

    // THEN
    expect(groups.map((group) => group.label)).toEqual(["Contact", "Data", "Workspace", "Other"]);
    expect(paths(groups, "contact")).toEqual([
      "contact.email",
      "contact.attributes",
      "contact.attributes.firstName",
    ]);
    expect(paths(groups, "data")).toEqual(["data.saved"]);
    expect(paths(groups, "workspace")).toEqual(["workspace.name"]);
    expect(paths(groups, "other")).toEqual([
      "unsubscribeUrl",
      "campaign.name",
      "event.name",
      "event.data",
    ]);
  });

  it("given edited local data, when grouping, then its paths replace the saved data paths", () => {
    // WHEN
    const groups = buildVariableGroups(SERVER, { order: { id: 7, items: [1] }, paid: true });

    // THEN
    expect(groups.find((group) => group.key === "data")?.variables).toEqual([
      { path: "data.order", type: "object" },
      { path: "data.order.id", type: "number" },
      { path: "data.order.items", type: "array" },
      { path: "data.paid", type: "boolean" },
    ]);
  });

  it("given empty local data, when grouping, then the data group is empty", () => {
    // WHEN
    const groups = buildVariableGroups(SERVER, {});

    // THEN
    expect(paths(groups, "data")).toEqual([]);
  });

  it("given context variables in the server list, when grouping, then each path appears once", () => {
    // WHEN
    const groups = buildVariableGroups([{ path: "campaign.name", type: "string" }], null);

    // THEN
    expect(paths(groups, "other")?.filter((path) => path === "campaign.name")).toHaveLength(1);
  });
});

describe("collectDataVariables", () => {
  it("given more keys than the limit, when collecting, then the list is cut and marked truncated", () => {
    // WHEN
    const result = collectDataVariables({ a: 1, b: { c: 2, d: 3 } }, 2);

    // THEN
    expect(result).toEqual({
      variables: [
        { path: "data.a", type: "number" },
        { path: "data.b", type: "object" },
      ],
      truncated: true,
    });
  });

  it("given data within the limit, when collecting, then it is complete", () => {
    // WHEN
    const result = collectDataVariables({ a: "x" });

    // THEN
    expect(result.truncated).toBe(false);
  });
});

describe("jsonType", () => {
  it.each([
    [null, "null"],
    [undefined, "null"],
    [[], "array"],
    [{}, "object"],
    [true, "boolean"],
    [1.5, "number"],
    ["x", "string"],
  ])("given %j, when typing, then it is %j", (value, expected) => {
    // WHEN
    const type = jsonType(value);

    // THEN
    expect(type).toBe(expected);
  });
});
