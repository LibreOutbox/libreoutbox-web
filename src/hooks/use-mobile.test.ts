import { act, renderHook } from "@testing-library/react";

import { useIsMobile } from "./use-mobile";

function mockMatchMedia(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<() => void>();

  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      get matches() {
        return matches;
      },
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    })),
  );

  return {
    change(next: boolean) {
      matches = next;
      listeners.forEach((listener) => {
        listener();
      });
    },
    listenerCount: () => listeners.size,
  };
}

describe("useIsMobile", () => {
  it("given a narrow viewport, when the viewport widens, then the hook follows the media query", () => {
    // GIVEN
    const media = mockMatchMedia(true);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);

    // WHEN
    act(() => {
      media.change(false);
    });

    // THEN
    expect(result.current).toBe(false);
  });

  it("given a mounted hook, when it unmounts, then it unsubscribes from the media query", () => {
    // GIVEN
    const media = mockMatchMedia(false);
    const { unmount } = renderHook(() => useIsMobile());

    // WHEN
    unmount();

    // THEN
    expect(media.listenerCount()).toBe(0);
  });
});
