import {
  componentStatuses,
  componentsToAnnounce,
  noticeKey,
  updateState,
  versionDetails,
  type ComponentStatus,
  type UpdateState,
} from "./versions";

function status(overrides: Partial<ComponentStatus> = {}): ComponentStatus {
  return {
    component: "SERVER",
    running: ["2.4.1"],
    latest: "2.5.0",
    releaseUrl: null,
    state: "UPDATE",
    ...overrides,
  };
}

describe("updateState", () => {
  it.each<[string[], string | null, string | null, UpdateState]>([
    [["2.4.1"], "2.4.1", null, "UP_TO_DATE"],
    [["2.5.0"], "2.4.1", null, "UP_TO_DATE"],
    [["2.4.1"], "2.4.2", null, "PATCH"],
    [["2.4.1"], "2.5.0", null, "UPDATE"],
    [["2.9.0"], "2.10.0", null, "UPDATE"],
    [["2.4.1"], "3.0.0", null, "UPDATE"],
    [["2.4.1"], "2.4.2", "2.4.2", "SECURITY"],
    [["2.4.1"], "2.5.0", "2.4.1", "UPDATE"],
    [["2.4.1"], "2.4.1", "2.4.2", "UP_TO_DATE"],
    [["1.1.0", "1.0.4"], "1.1.0", null, "UPDATE"],
    [[], "1.1.0", null, "UNKNOWN"],
    [["0.0.0-dev"], "1.1.0", null, "UNKNOWN"],
    [["2.4.1"], null, null, "UNKNOWN"],
  ])(
    "given %j running, latest %s and secure from %s, when comparing, then it is %s",
    (running, latest, minimumSecure, expected) => {
      // WHEN
      const state = updateState(running, latest, minimumSecure);

      // THEN
      expect(state).toBe(expected);
    },
  );
});

describe("componentStatuses", () => {
  it("given the server's answer, when combining, then the dashboard's own version is added", () => {
    // WHEN
    const statuses = componentStatuses(
      {
        enabled: true,
        updateCheckEnabled: true,
        components: [
          { component: "DASHBOARD", running: [], latest: "1.5.0", releaseUrl: "https://a.b" },
          { component: "RENDERER", running: [] },
        ],
      },
      "1.4.1",
    );

    // THEN
    expect(statuses).toEqual([
      {
        component: "DASHBOARD",
        running: ["1.4.1"],
        latest: "1.5.0",
        releaseUrl: "https://a.b",
        state: "UPDATE",
      },
      { component: "RENDERER", running: [], latest: null, releaseUrl: null, state: "UNKNOWN" },
    ]);
  });
});

describe("notices", () => {
  it.each<[UpdateState, boolean]>([
    ["UNKNOWN", false],
    ["UP_TO_DATE", false],
    ["PATCH", false],
    ["UPDATE", true],
    ["SECURITY", true],
  ])("given the state %s, when choosing what to announce, then announced is %s", (state, shown) => {
    // WHEN
    const announced = componentsToAnnounce([status({ state })]);

    // THEN
    expect(announced).toHaveLength(shown ? 1 : 0);
  });

  it("given a release that becomes a security update, when identifying the notice, then the key changes", () => {
    // WHEN
    const keys = [status(), status({ state: "SECURITY" }), status({ latest: "2.6.0" })].map(
      noticeKey,
    );

    // THEN
    expect(new Set(keys).size).toBe(3);
  });
});

describe("versionDetails", () => {
  it("given known and unknown versions, when formatting, then each component has a line", () => {
    // WHEN
    const details = versionDetails([status(), status({ component: "RENDERER", running: [] })]);

    // THEN
    expect(details).toBe("Server: 2.4.1\nRenderer: unknown");
  });
});
