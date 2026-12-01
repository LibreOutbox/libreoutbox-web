import { GET } from "./route";

describe("GET /api/health", () => {
  it("given a running app, when the health route is called, then it returns ok without caching", async () => {
    // WHEN
    const response = GET();

    // THEN
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });
});
