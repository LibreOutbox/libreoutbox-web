import { runStatusLabel, runStatusTone } from "./run-status";

describe("run status", () => {
  it.each([
    ["EXITED", "Completed at exit", "success"],
    ["COMPLETED", "Completed", undefined],
    ["FAILED", "Failed", undefined],
  ] as const)("given %s, when describing it, then it reads %j", (status, label, tone) => {
    // WHEN
    const result = [runStatusLabel(status), runStatusTone(status)];

    // THEN
    expect(result).toEqual([label, tone]);
  });
});
