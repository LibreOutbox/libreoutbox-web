import { cn } from "./utils";

describe("cn", () => {
  it.each([
    [["px-2", "px-4"], "px-4"],
    [["text-sm", false, undefined, "font-medium"], "text-sm font-medium"],
    [["bg-muted", { "bg-primary": true }], "bg-primary"],
  ])("given %j, when merging class names, then returns %s", (inputs, expected) => {
    // WHEN
    const result = cn(...inputs);

    // THEN
    expect(result).toBe(expected);
  });
});
