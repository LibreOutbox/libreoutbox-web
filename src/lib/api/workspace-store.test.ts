import {
  getWorkspaceId,
  resetWorkspaceStoreForTests,
  setWorkspaceId,
  subscribeWorkspaceId,
} from "./workspace-store";

describe("workspace store", () => {
  it("given a stored selection, when the store hydrates, then it is restored from local storage", () => {
    // GIVEN
    window.localStorage.setItem("libreoutbox.workspaceId", "ws-1");

    // WHEN
    const workspaceId = getWorkspaceId();

    // THEN
    expect(workspaceId).toBe("ws-1");
  });

  it("given a subscriber, when the workspace changes, then it is notified and the value is persisted", () => {
    // GIVEN
    const listener = vi.fn();
    subscribeWorkspaceId(listener);

    // WHEN
    setWorkspaceId("ws-2");
    setWorkspaceId("ws-2");

    // THEN
    expect(listener).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem("libreoutbox.workspaceId")).toBe("ws-2");
  });

  it("given a selection, when it is cleared, then storage is cleared and unsubscribed listeners are not called", () => {
    // GIVEN
    setWorkspaceId("ws-3");
    const listener = vi.fn();
    const unsubscribe = subscribeWorkspaceId(listener);
    unsubscribe();

    // WHEN
    setWorkspaceId(null);

    // THEN
    expect(getWorkspaceId()).toBeNull();
    expect(window.localStorage.getItem("libreoutbox.workspaceId")).toBeNull();
    expect(listener).not.toHaveBeenCalled();
  });

  it("given unavailable storage, when selecting a workspace, then the in-memory value still works", () => {
    // GIVEN
    resetWorkspaceStoreForTests();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });

    // WHEN
    setWorkspaceId("ws-4");

    // THEN
    expect(getWorkspaceId()).toBe("ws-4");
  });
});
