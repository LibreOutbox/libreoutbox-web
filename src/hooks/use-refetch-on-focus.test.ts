import { renderHook } from "@testing-library/react";

import { useRefetchOnFocus } from "./use-refetch-on-focus";

describe("useRefetchOnFocus", () => {
  it("given a picker, when the window regains focus, then it refreshes", () => {
    // GIVEN
    const refresh = vi.fn();
    renderHook(() => {
      useRefetchOnFocus(refresh);
    });

    // WHEN
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));

    // THEN
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["disabled", false, false],
    ["unmounted", true, true],
  ])(
    "given the hook is %s, when the window regains focus, then nothing is refreshed",
    (_, enabled, unmount) => {
      // GIVEN
      const refresh = vi.fn();
      const view = renderHook(() => {
        useRefetchOnFocus(refresh, enabled);
      });

      if (unmount) {
        view.unmount();
      }

      // WHEN
      window.dispatchEvent(new Event("focus"));

      // THEN
      expect(refresh).not.toHaveBeenCalled();
    },
  );
});
